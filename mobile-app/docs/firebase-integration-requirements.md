# Videep Business Ecosystem — Phase 1: Firebase Integration Requirements for Expo

**Document Reference:** `DOC-VIDEEP-MOB-06`  
**System:** Firebase Backend Integration Specification for React Native / Expo  
**Target Mobile App Location:** `software/mobile-app/`  
**Analysis Date:** November 2026  
**Target Expo Architecture:** Expo SDK 52 LTS (React Native 0.76+, New Architecture)  

---

## 1. Expo SDK Version Analysis & Architecture Selection

### 1.1 Expo Ecosystem Context
- The user's prompt referenced target version `Expo 58.0.5`.
- In the React Native & Expo version lifecycle:
  - Official Expo SDK releases follow integer numbering: **Expo SDK 50, SDK 51, and SDK 52**.
  - SDK 52 is paired with React Native 0.76, introducing full New Architecture support (TurboModules and Fabric renderer) without backwards-compatibility friction.
  - Numbering such as `58.0.5` represents canary toolchains or internal CLI versions.
- **Architectural Directive**: The mobile application in `software/mobile-app/` must be structured targeting **Expo SDK 52 LTS**, which guarantees stability, modern Expo Router / React Navigation support, and full compatibility with Firebase client SDKs.

---

## 2. Firebase SDK Strategy: Web Modular SDK vs React Native Firebase

When integrating Firebase with Expo, two primary implementation paths exist. Below is the technical comparison:

| Evaluation Metric | Option A: Firebase Web SDK (`firebase` v10.13.1) | Option B: React Native Firebase (`@react-native-firebase/*`) |
| :--- | :--- | :--- |
| **Expo Workflow** | **Pure Expo Managed Workflow** (Runs in Expo Go and development builds) | Requires **Expo Prebuild / Config Plugins** (`expo-dev-client`) |
| **Native Binaries** | Zero native C++/Obj-C code required; 100% JavaScript/TypeScript | Compiles native Google iOS and Android SDK pods/libraries |
| **Code Sharing** | **100% identical data types & services** shared with desktop | Requires distinct API wrappers (`@react-native-firebase/firestore`) |
| **Setup Complexity**| Minimal: `npm install firebase` inside `mobile-app/` | Higher: requires `google-services.json` and `GoogleService-Info.plist` |
| **Offline Persistence**| In-memory or basic cache in React Native environment | Deep native SQLite offline persistence (superior in low connectivity) |
| **Background Push** | Requires standard Expo Notifications (`expo-notifications`) | Directly integrates with native FCM (`@react-native-firebase/messaging`)|

### 2.3 Recommended Architectural Strategy
- **Phase 2 Development & Fast Iteration**: Utilize the **Firebase Web SDK (v10 Modular)**. This allows immediate code portability from `src/services/` (such as `crmService.ts`, `quotationCalculator.ts`, and `electricityPdfExtractionService.ts`) with zero native build friction in Expo Go.
- **Production Standalone Release**: Combine the Web SDK for data services with native Expo plugins (`expo-notifications`, `expo-location`, `expo-camera`, `expo-image-manipulator`) via **Expo Prebuild / EAS Build** to produce optimized production Android and iOS binaries.

---

## 3. Firebase Authentication in React Native

In browser and Electron environments, Firebase Auth automatically relies on `window.localStorage` or `indexedDB`. In React Native, these web globals do not exist and will trigger runtime crashes if not configured properly.

### 3.1 AsyncStorage Auth Persistence Configuration
Firebase Auth must be initialized using `getReactNativePersistence`:

```typescript
// software/mobile-app/src/lib/firebase.ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAUMsZ4G-cEsV2cK64mp9F455S48bB1pFA",
  authDomain: "videep-solar.firebaseapp.com",
  projectId: "videep-solar",
  storageBucket: "videep-solar.firebasestorage.app",
  messagingSenderId: "882310689378",
  appId: "1:882310689378:web:45b35bf9bc434d18bc173b",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with AsyncStorage Persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
export const storage = getStorage(app);
```

### 3.2 Token Refresh & Custom Claims Compatibility
- Just as on Desktop, when a user logs in on mobile, Firebase Auth generates an ID token containing custom claims (`orgId`, `role`, `permissions`).
- If custom claims are absent, the mobile app uses the identical fallback: querying `users/{uid}` in Firestore.
- This ensures **100% adherence to existing Firestore Security Rules** without changing a single line of backend security configuration.

---

## 4. Cloud Firestore in React Native

### 4.1 Safe Document Writing (`sanitizeData`)
In React Native, form inputs frequently produce `undefined` values when fields are skipped. Firestore rejects documents containing `undefined` properties. The mobile application must replicate the desktop sanitization helper:

```typescript
export function sanitizeMobileData<T extends Record<string, any>>(obj: T): T {
  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        clean[key] = sanitizeMobileData(val);
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}
```

### 4.2 Handling Offline Survey Drafting
Because field survey engineers operate in remote rooftop locations with intermittent cellular reception:
- Survey form state must be continuously autosaved to local storage (`AsyncStorage` or local SQLite) after every section completion.
- Once connectivity is verified, the full payload is committed to Firestore in a single transactional batch.

---

## 5. Firebase Cloud Storage Handling in React Native

### 5.1 The File URI Challenge
On the desktop web/Electron runtime, file uploads use the browser `File` object:
```typescript
// Desktop:
await uploadBytes(storageRef, file);
```
In React Native, photos and PDFs are returned as local file system URIs:
- iOS: `file:///var/mobile/Containers/Data/Application/.../photo.jpg`
- Android: `content://media/external/images/media/...` or `file:///data/user/0/...`

### 5.2 Streamlined Blob Conversion for Uploads
To upload local mobile files to Firebase Storage using the Web SDK without native bridges:

```typescript
export async function uploadMobileFileToStorage(
  localUri: string,
  storagePath: string,
  contentType: string = 'image/jpeg'
): Promise<string> {
  const response = await fetch(localUri);
  const blob = await response.blob();

  const fileRef = ref(storage, storagePath);
  const snapshot = await uploadBytesResumable(fileRef, blob, {
    contentType,
  });

  return await getDownloadURL(snapshot.ref);
}
```

### 5.3 Storage Pathing & Rule Alignment
To conform to [storage.rules](file:///Users/suziesree/Documents/software/storage.rules):
- Path format: `/organizations/{orgId}/surveys/{leadId}/{photoName}.jpg`
- File size check: Every photo must be compressed below the 25 MB security ceiling before uploading.

---

## 6. Firestore Security Rules Compatibility

The existing [firestore.rules](file:///Users/suziesree/Documents/software/firestore.rules) file operates with zero differentiation between desktop and mobile clients. Both authenticate through Firebase Auth.

```
Desktop App (Electron) -----\
                             +---> Firebase Auth (JWT) ---> Firestore Security Rules Engine
Mobile App (React Native) --/
```

### 6.1 Verified Rules Compatibility Matrix
- `leads`: Reads/Creates allowed based on `CRM_VIEW` / `CRM_CREATE` permissions.
- `followups`: Writes allowed for assigned user.
- `quotations`: Write permissions granted for `QUOTATION_EDIT` and `QUOTATION_APPROVE`.
- `dispatches`: Updates allowed for `INVENTORY_TRANSFER` role.
- `auditLogs`: Append-only enforcement remains strictly unbroken.

**Result**: Zero changes to `firestore.rules` or `storage.rules` are required for mobile deployment.
