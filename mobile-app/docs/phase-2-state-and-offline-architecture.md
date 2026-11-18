# Videep Mobile Ecosystem — Phase 2: State Management & Offline Architecture

**Document Reference:** `DOC-VIDEEP-MOB-P2-04`  
**System:** State Management, Offline Caching, & Background Sync Protocol  
**Target Mobile App Location:** `software/mobile-app/`  
**Target Libraries:** Zustand v4, TanStack Query v5, AsyncStorage, NetInfo  
**Date:** November 2026  

---

## 1. Dual-Store State Management Architecture

The mobile application mirrors the desktop's clean separation of concerns by employing a **Dual-Store Architecture**:
1. **Client / UI Reactive State (`Zustand`)**: Manages session credentials, active tenant context, filter criteria, UI modals, camera staging, and offline sync queue telemetry.
2. **Server State & Cache (`TanStack Query`)**: Manages remote Firestore document collections, background re-validation, query pagination, and optimistic updates.

```mermaid
graph TD
    subgraph UIComponents ["UI Component Layer (Screens & Modals)"]
        Screen[Mobile Screens]
    end

    subgraph StateLayer ["State Management Layer"]
        ZustandStore["Zustand Client Store<br/>• Session & User Profile<br/>• Active Filters & Location<br/>• Offline Sync Queue State"]
        ReactQuery["TanStack Query Cache<br/>• Leads Cache (TTL: 5m)<br/>• Surveys Cache<br/>• Inventory Cache"]
    end

    subgraph PersistenceLayer ["Local Offline Persistence Layer"]
        AsyncStorage["AsyncStorage Engine<br/>• Session Refresh Tokens<br/>• Unsubmitted Survey Drafts<br/>• Pending Mutations Queue"]
        LocalFileSystem["Expo FileSystem<br/>• Compressed Photo Staging<br/>• Offline PDF Storage"]
    end

    subgraph RemoteBackend ["Remote Firebase Platform"]
        Firestore[(Cloud Firestore)]
        Storage[(Cloud Storage)]
    end

    Screen <--> ZustandStore
    Screen <--> ReactQuery
    ZustandStore <--> AsyncStorage
    ReactQuery <--> AsyncStorage
    Screen --> LocalFileSystem
    ReactQuery <--> Firestore
    LocalFileSystem --> Storage
```

---

## 2. Store Specifications

### 2.1 `useAuthStore` (Session & Permissions)
```typescript
interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  role: 'ADMIN' | 'TECHNICAL' | 'SALES' | null;
  permissions: PermissionKey[];
  isLoading: boolean;
  activeLocationId: string; // 'ALL' or 'Coimbatore', 'Palani', etc.
  
  setProfile: (profile: UserProfile | null) => void;
  setActiveLocation: (locId: string) => void;
  hasPermission: (perm: PermissionKey) => boolean;
  logout: () => Promise<void>;
}
```
- **Session Persistence**: Initialized via `initializeAuth` with `getReactNativePersistence(AsyncStorage)`.
- **Role Verification**: Directly reads `profile.role` from Firestore, matching existing desktop authorization rules.

### 2.2 `useOfflineSyncStore` (Queue & Telemetry)
```typescript
interface QueuedMutation {
  id: string;
  type: 'UPDATE_LEAD' | 'SAVE_SURVEY' | 'SUBMIT_SURVEY' | 'UPLOAD_PHOTO' | 'CREATE_QUOTE';
  collection: string;
  docId: string;
  payload: Record<string, any>;
  createdAt: string;
  retryCount: number;
}

interface OfflineSyncState {
  isOnline: boolean;
  isSyncing: boolean;
  queue: QueuedMutation[];
  activeDraftSurvey: Partial<SiteSurveyChecklistData> | null;
  
  enqueueMutation: (mutation: Omit<QueuedMutation, 'id' | 'createdAt' | 'retryCount'>) => void;
  dequeueMutation: (id: string) => void;
  saveSurveyDraft: (leadId: string, data: Partial<SiteSurveyChecklistData>) => void;
  flushQueue: () => Promise<void>;
}
```

---

## 3. Offline Storage & Background Sync Protocol

### 3.1 Unsubmitted Survey Draft Autosave
Because rooftop site surveys encompass 40+ inputs, data loss caused by accidental closure or dead batteries is completely prevented:
1. Every input blur event dispatches `saveSurveyDraft(leadId, currentFormData)`.
2. The payload is written to `AsyncStorage.setItem(`@survey_draft_${leadId}`, jsonString)`.
3. When the technician navigates to the survey screen, the app inspects `AsyncStorage` and pre-populates draft values with a banner: *"Unsubmitted local draft restored"*.

### 3.2 Network Status Detection & Queue Flush
- Monitored via `@react-native-community/netinfo`.
- When connectivity transitions from `isConnected: false` to `isConnected: true`:
  1. The sync banner updates to *"Network Restored — Syncing queued changes..."*.
  2. The app refreshes the Firebase Auth JWT (`auth.currentUser.getIdToken(true)`).
  3. Queued document updates (`updateDoc`) are executed sequentially against Firestore.
  4. Upon 200 OK confirmation from Firestore, items are dequeued from `AsyncStorage`.

### 3.3 Photo Compression & Upload Pipeline
```
[ Device Camera ] -> High-Res Photo (~12 MB RAW)
       |
       v
[ expo-image-manipulator ] -> Resize max dimension: 1600px, JPEG Quality: 0.70
       |
       v
[ Local FileSystem Cache ] -> Compressed File (~420 KB)
       |
       v
[ Network Check ]
  |-- (Offline) -> Register in Upload Queue & show "Queued for Cloud"
  |-- (Online)  -> Stream via uploadBytesResumable to /organizations/.../surveys/
       |
       v
[ Firestore Mutation ] -> Append Download URL to lead.siteSurveyChecklist.photos
```

---

## 4. Loading, Error, Offline & Empty State UI Specifications

| State Concept | Visual Component / Feedback | Behavior & Recovery |
| :--- | :--- | :--- |
| **Data Fetching** | `SkeletonCard` / Shimmer Effect | Replaces layout jumps; renders animated gray placeholders matching the exact dimensions of `LeadCard` or `JobCard`. |
| **Pull-to-Refresh** | Native `RefreshControl` | Standard iOS/Android pull action triggers TanStack Query `refetch()` with haptic feedback. |
| **Empty State** | `EmptyStateIllustration` | Clean vector icon (e.g. Empty Briefcase or Solar Panel), cheerful message (e.g. *"No pending site surveys in Palani today"*), and Refresh CTA. |
| **Network Error** | `FloatingNetworkBanner` | Slides down from top header in Rose 100 (`#FFE4E6`): *"No internet connection. Changes will save locally and sync when back online."* |
| **Sync in Progress** | `SyncPill` in Header | Pill turns amber with spinning arrows: `Syncing (2 items)...` $\to$ Turns emerald checkmark: `Synced`. |
| **Fatal Form Error**| `InlineAlertBox` | Displays exact validation error (e.g., *"Sanctioned Load cannot be less than proposed plant capacity"*) directly below the offending input. |
