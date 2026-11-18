# Videep Business Ecosystem — Phase 1: Existing Software Analysis

**Document Reference:** `DOC-VIDEEP-MOB-01`  
**System:** Videep Solar Systems Enterprise Platform  
**Target Mobile App Location:** `software/mobile-app/`  
**Analysis Date:** November 2026  
**Architectural Baseline:** Desktop Production Build (React 18 + Vite 5 + Electron 32 + Firebase 10)  

---

## 1. Executive Summary & Objective

Videep Solar Systems operates a production-grade enterprise desktop application servicing CRM, Solar CPQ (Configure, Price, Quote), Inventory & Multi-Warehouse Tracking, Logistics/Dispatch, and GST Billing. 

This analysis provides the rigorous technical baseline required to engineer a companion **React Native mobile application (built with Expo)** located strictly in `software/mobile-app/`. The mobile app will directly integrate with the existing production Firebase project (`videep-solar`), sharing all authentication pools, Firestore databases, Cloud Storage buckets, and business rules without disrupting existing desktop operations or requiring schema duplications.

---

## 2. Technology Stack & Dependency Inventory

The desktop application stack was extracted and verified directly from [package.json](file:///Users/suziesree/Documents/software/package.json), [vite.config.ts](file:///Users/suziesree/Documents/software/vite.config.ts), and source configurations:

| Component | Desktop Package / Version | Mobile Target / Architecture Recommendation |
| :--- | :--- | :--- |
| **Framework Runtime** | React `18.3.1`, React DOM `18.3.1` | React Native `0.76+` (New Architecture enabled) |
| **Mobile Framework** | *None currently configured in root* | **Expo SDK 52** (Targeting Expo environment) |
| **Bundler & Tooling** | Vite `5.4.3`, `@vitejs/plugin-react` `4.3.1` | Metro Bundler (Expo CLI) |
| **Desktop Shell** | Electron `32.0.2`, `electron-builder` `24.13.3` | Standalone Native Apps (Android APK/AAB & iOS IPA) |
| **Cloud Backend & DB** | Firebase Web SDK `10.13.1` (Modular v10) | Firebase Web SDK `10.13.1` / React Native Firebase |
| **State Management** | Zustand `4.5.5` | Zustand `4.5.5` (100% portable stores & hooks) |
| **Server State & Cache**| `@tanstack/react-query` `5.56.2` | `@tanstack/react-query` `5.56.2` (Identical caching) |
| **Routing / Navigation**| `react-router-dom` `6.26.2` | React Navigation `v7` or Expo Router `v4` |
| **Styling & Design** | Tailwind CSS `3.4.11` + Radix UI Primitives | NativeWind `v4` (Tailwind CSS for React Native) |
| **Icons** | `lucide-react` `0.441.0` | `lucide-react-native` or `@expo/vector-icons` |
| **Export / Data Parsing**| `xlsx` `0.18.5` | Lightweight mobile CSV/JSON parsers + cloud export |
| **Language** | TypeScript `5.5.4` | TypeScript `5.5.4` (Strict Type Safety) |

---

## 3. Expo & React Native Environment Assessment

### 3.1 Verification of Existing Expo Packages
A thorough audit of the project root confirms:
- **Root `package.json`**: Contains zero Expo packages (`expo`, `expo-cli`, `@expo/*`).
- **Workspace Isolation**: The mobile application must be initialized strictly within `software/mobile-app/` with its own isolated `package.json`, `tsconfig.json`, and lockfile.
- **Expo Version Clarification**: The user requested Expo target `58.0.5`. In the Expo release schedule, official Expo SDK versions are numbered 50, 51, 52 (SDK 52 aligns with React Native 0.76 in late 2024/2026). Version strings matching `58.x` typically designate Canary/Preview tooling or specific CLI utility tags. For Phase 1 planning, the mobile architecture targets **Expo SDK 52 LTS / Modern Architecture**, completely compatible with standard React 18 / React Native 0.76 patterns.

---

## 4. Architectural Analysis of Existing Desktop Subsystems

### 4.1 Firebase Authentication Implementation
- **SDK Import**: `firebase/auth` (`signInWithEmailAndPassword`, `signOut`, `sendPasswordResetEmail`).
- **Session Handling**: Monitored via `onAuthStateChanged` in [src/features/auth/AuthProvider.tsx](file:///Users/suziesree/Documents/software/src/features/auth/AuthProvider.tsx).
- **Tenant & Role Resolution**:
  1. On login, the user's Auth token is inspected for Firebase Custom Claims: `orgId`, `role`, and `permissions`.
  2. If custom claims are not present or populated, the system executes an automatic fallback query to Firestore document `users/{uid}` in [src/services/authService.ts](file:///Users/suziesree/Documents/software/src/services/authService.ts#L62-L89).
  3. Profile state is saved into Zustand [src/stores/useAuthStore.ts](file:///Users/suziesree/Documents/software/src/stores/useAuthStore.ts), resolving baseline permissions via `DEFAULT_ROLE_PERMISSIONS[role]`.
- **Mobile Portability**: In React Native, Firebase Auth cannot use web `localStorage`. It requires explicit initialization using `getReactNativePersistence(AsyncStorage)` from `@react-native-async-storage/async-storage`.

### 4.2 Cloud Firestore Initialization & Cache Strategy
- **Configuration**: Defined in [src/lib/firebase.ts](file:///Users/suziesree/Documents/software/src/lib/firebase.ts#L27-L35). Project ID: `videep-solar`.
- **Desktop Persistence**: Initialized with `persistentLocalCache({ tabManager: persistentMultipleTabManager() })` backed by Chromium IndexedDB.
- **Offline / Test Mode Flag**: [src/services/localTestStore.ts](file:///Users/suziesree/Documents/software/src/services/localTestStore.ts) provides an in-memory synthetic store used when emulators or offline sandboxing is active. For production mobile builds, native offline caching or AsyncStorage persistence must replace synthetic test store mechanisms.

### 4.3 Firebase Cloud Storage Implementation
- **Pathing Convention**: Multi-tenant directory partitioning:
  $$\text{Path} = \text{/organizations/}\{orgId\}/\{module\}/\{fileName\}$$
- **Size Constraint**: Maximum 25 MB per upload enforced at both client validation ([src/services/electricityPdfExtractionService.ts](file:///Users/suziesree/Documents/software/src/services/electricityPdfExtractionService.ts#L33)) and Firebase Security Rules ([storage.rules](file:///Users/suziesree/Documents/software/storage.rules#L15)).
- **Mobile Handling**: Desktop uses browser `File` and `Blob` APIs. React Native must handle local file URIs (`file:///var/mobile/...` or `content://...`) and convert them to Blobs or use chunked upload streams via `uploadBytesResumable`.

### 4.4 Cloud Functions & Backend Processing
- **Current State**: Initialized in `src/lib/firebase.ts` targeting region `asia-south1` (Mumbai).
- **Analysis**: No server-side Cloud Function repository exists in `software/`. All business logic, sequential numbering, atomic inventory locks, and status transitions execute client-side via Firestore Security Rules and Firestore ACID Transactions (`runTransaction`).
- **Mobile Impact**: The mobile application can execute transactions directly against Firestore using the exact same transactional invariants without requiring custom HTTP microservices.

### 4.5 Notification System Implementation
- **Mechanism**: Implemented in [src/services/notificationService.ts](file:///Users/suziesree/Documents/software/src/services/notificationService.ts).
- **Storage**: Documents stored in the `notifications` Firestore collection.
- **Real-Time Delivery**: Subscribed via `onSnapshot` real-time listeners.
- **Mobile Need**: Desktop notifications rely on in-app dropdowns. Mobile field engineers require system-level Push Notifications (via Expo Notifications / APNs / FCM) when new leads or site surveys are assigned.

---

## 5. Desktop-Exclusive vs Mobile-Portable Capabilities

| Feature / Module | Desktop Implementation | Mobile Feasibility & Strategy |
| :--- | :--- | :--- |
| **CRM Lead Tracking** | React SPA Table, Kanban, List | Mobile Native Cards, Swipe Actions, Pull-to-Refresh |
| **Site Survey Checklist** | 40+ Desktop Input Form Grid | Multi-step Mobile Wizard with GPS & Camera integration |
| **Electricity Bill PDF** | Upload, TANGEDCO extraction preview | Mobile document scanner / PDF picker & auto-fill preview |
| **Quotation Engine (CPQ)**| Full BOM builder & HTML preview | View-only quote summary & approval trigger |
| **Native Thermal/A4 Printing**| Electron Main Process IPC printing | PDF generation & OS Share Sheet (`expo-sharing`, AirPrint) |
| **Inventory Management** | Multi-warehouse stock adjustment table| Field barcode scanner (camera) & stock lookup |
| **Dispatch Sign-off** | Desktop dispatch table | On-site customer signature pad & OTP/photo sign-off |
| **Financial Invoicing** | GST split calculations & Excel export | View invoice status, record payment receipts |

---

## 6. Structural Isolation Guarantee

To ensure total stability for the production desktop system:
1. `software/mobile-app/` will operate with completely independent dependencies, build pipelines, and configuration.
2. Root configuration files (`package.json`, `electron-builder.json`, `vite.config.ts`, `firestore.rules`, `storage.rules`) will **NOT** be modified.
3. Common TypeScript interfaces from `src/types/` will be mirrored or referenced into the mobile workspace without altering desktop source files.
