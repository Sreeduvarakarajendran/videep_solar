# Videep Business Ecosystem — Phase 1: Risk Analysis & Conflict Resolution Report

**Document Reference:** `DOC-VIDEEP-MOB-08`  
**System:** Operational Risk Assessment & Resilience Engineering  
**Target Mobile App Location:** `software/mobile-app/`  
**Analysis Date:** November 2026  
**Audience:** Senior Architects & Product Stakeholders  

---

## 1. Executive Summary

Deploying a mobile application into field operations across Tamil Nadu introduces physical hazards that do not exist in the climate-controlled office desktop environment: **spotty cellular connectivity on rural rooftops, high-resolution camera data payloads, concurrent document edits between office managers and field reps, and device hardware spoofing**.

This document systematically analyzes each threat vector and details concrete, deterministic architectural mitigations.

---

## 2. Risk Matrix & Threat Catalog

```mermaid
quadrantChart
    title Risk Impact vs Probability Matrix
    x-axis Low Probability --> High Probability
    y-axis Low Impact --> Critical Impact
    quadrant-1 Immediate Mitigation Required
    quadrant-2 Architectural Guardrails Needed
    quadrant-3 Monitor & Log
    quadrant-4 Standard Error Handling
    "Offline Survey Data Loss": [0.85, 0.90]
    "Photo Upload Failures on 2G/3G": [0.80, 0.75]
    "Concurrent Edits (Desktop vs Mobile)": [0.65, 0.70]
    "Fake GPS / Mock Location Spoofing": [0.40, 0.80]
    "Auth Token Expiration While Offline": [0.70, 0.50]
    "Mobile PDF Generation Out-of-Memory": [0.55, 0.65]
```

---

## 3. Detailed Threat Analysis & Mitigation Specifications

### 3.1 Risk 1: Offline Data Loss During Remote Rooftop Site Surveys
- **Threat Vector**: A technical engineer spends 45 minutes on a rooftop recording 40+ electrical measurements, cable distances, and roof dimensions. A cellular dropout occurs. If the user navigates away or the OS kills the background app due to low memory, unsaved survey progress is permanently lost.
- **Architectural Mitigation**:
  1. **Continuous Local Auto-Save**: Implement an autosave middleware that serializes the active survey form to device `AsyncStorage` or local SQLite on every input blur and section change.
  2. **Draft Recovery Prompt**: When opening the Site Survey module, the app inspects local storage:
     `"Unsaved site survey draft found for this lead (Saved 12 mins ago). Would you like to resume?"`
  3. **Atomic Batch Sync**: The final submission to Firestore is only triggered once network connectivity is confirmed via `@react-native-community/netinfo`.

---

### 3.2 Risk 2: High-Resolution Photo Upload Failures & Mobile Data Depletion
- **Threat Vector**: Modern smartphone cameras take 48-108 megapixel photos resulting in 10-15 MB file sizes per image. A field survey requiring 5-8 photos generates over 80 MB of upload data. On rural 2G/3G connections, upload timeouts, battery drain, and Firebase Storage timeout exceptions will be frequent.
- **Architectural Mitigation**:
  1. **Client-Side Image Manipulation**: Before any upload attempt, pipe photos through `expo-image-manipulator`:
     - Resize maximum dimension (width/height) to **1600px**.
     - Compress JPEG quality to **0.70 (70%)**.
     - Reduces average file size from **12 MB down to ~450 KB (a 96% reduction)** with zero loss of engineering legibility for meters or cracks.
  2. **Sequential Background Queue**: Never fire 8 concurrent uploads. Upload sequentially via `uploadBytesResumable` with retry backoff and progress indicators.

---

### 3.3 Risk 3: Concurrent Edit Collisions (Desktop Manager vs Mobile Field Rep)
- **Threat Vector**: A Sales Representative in the field updates lead notes and changes status to `QUALIFIED`, while simultaneously an office manager on Desktop reassigns the lead or updates the estimated budget. In standard Firestore `setDoc(ref, payload)`, the last write unconditionally overwrites and clobbers previous fields (**Last-Write-Wins hazard**).
- **Architectural Mitigation**:
  1. **Granular Field-Level Updates**: Never use whole-document `setDoc` for updates. Both desktop and mobile must use `updateDoc(docRef, { 'salesOrderForm.notes': value, updatedAt: timestamp })`. Granular dot-notation ensures independent field writes merge smoothly without clobbering.
  2. **Optimistic UI with Conflict Toast**: If the remote `updatedAt` is newer than the locally fetched timestamp, display an ambient banner:
     `"This lead was updated by office staff just now. Pull down to refresh latest changes."`

---

### 3.4 Risk 4: Fake GPS / Mock Location Spoofing for Field Surveys
- **Threat Vector**: An unscrupulous surveyor could sit in an office and complete site survey checklists using Android Developer "Mock Location" tools, fabricating coordinates without physically visiting the customer property.
- **Architectural Mitigation**:
  1. **Mock Location Detection**: Inspect `expo-location` location object:
     ```typescript
     const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
     if (loc.mocked) {
       throw new Error('Fake GPS / Mock Location detected. Site Survey must be conducted physically at the property.');
     }
     ```
  2. **GPS Accuracy Threshold**: Require `loc.coords.accuracy <= 25` (meters). Rooftop sky views provide high satellite visibility (< 10m accuracy). If accuracy is $> 50\text{m}$, prompt the user to step into an open area.

---

### 3.5 Risk 5: Firebase Auth Session Expiration While Offline
- **Threat Vector**: Firebase ID tokens expire after 60 minutes. If a surveyor is offline on a remote roof for 3 hours, attempting to submit a completed survey may trigger a `FirebaseError: auth/id-token-expired` or permission denied before the token can refresh.
- **Architectural Mitigation**:
  1. Ensure `AsyncStorage` persistence is active via `getReactNativePersistence`.
  2. The Firebase Web SDK caches refresh tokens locally. Prior to committing network writes, explicitly invoke `auth.currentUser.getIdToken(true)` inside a connectivity listener to refresh the JWT before pushing queued survey payloads.

---

### 3.6 Risk 6: Heavy PDF Proposal Generation on Mobile Devices
- **Threat Vector**: The desktop application utilizes `html2pdf.js` and Chromium print engines to generate complex 12-page solar proposals with high-resolution graphs, tables, and BOM listings. Running heavy HTML-to-Canvas-to-PDF compilation on budget Android smartphones causes severe out-of-memory (OOM) app crashes and frozen UIs.
- **Architectural Mitigation**:
  - **Mobile Role**: The mobile app allows field sales reps to view a **lightweight native preview** of the quotation financials and share pre-generated PDF download URLs via the OS Share Sheet (`expo-sharing`).
  - **Generation Role**: Full PDF document rendering remains offloaded to the desktop software or a lightweight cloud generator, protecting mobile device performance.

---

## 4. Conflict Resolution Protocol Matrix

| Entity | Conflict Scenario | Resolution Rule |
| :--- | :--- | :--- |
| **Lead Status** | Mobile sets `QUALIFIED`; Desktop sets `LOST` | Desktop Manager/Admin role takes precedence. System logs transition in `ActivityTimeline`. |
| **Electricity Bill PDF** | PDF has consumer "Prabhakaran"; Lead has "Radhika Prabhakaran" | Conflict Resolution Dialog prompts user to select either or retain both as co-owners. |
| **Stock Reservation** | Mobile tries to reserve unavailable warehouse stock | **Immediate Block**: Sales reps are unauthorized to reserve stock; inventory checks reject negative balances. |
| **Survey Coordinates** | Mobile GPS disagrees with customer address pin | Record both: `address` (entered string) and `actualGpsCoordinates` (satellite fix). Flag delta for engineering review. |
