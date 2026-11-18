# Videep Mobile Ecosystem: Phase 2 Mobile Implementation Plan & Technical Blueprint

**Document Reference**: `software/mobile-app/docs/mobile-implementation-plan.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, Lead Mobile Developers  
**Target Environment**: `software/mobile-app/` (Expo SDK 58, React Native 0.88, React 19, TypeScript)  

---

## 1. Architectural Blueprint & Target Structure

All new mobile application code will reside exclusively inside `software/mobile-app/`. No files inside `software/src/` or `software/electron/` will be altered.

```
software/mobile-app/
├── app/
│   ├── _layout.tsx                          # Root Provider, Font loader, Auth gatekeeper
│   ├── index.tsx                            # Dynamic entry redirect based on auth & role
│   ├── (auth)/
│   │   ├── login.tsx                        # Branded Videep Solar login screen
│   │   └── forgot-password.tsx              # Password reset flow
│   ├── (technician)/
│   │   ├── _layout.tsx                      # Technician Bottom Tab Navigator
│   │   ├── (tabs)/
│   │   │   ├── assignments.tsx              # My Assigned Leads & Site Visits
│   │   │   ├── surveys.tsx                  # In-Progress & Completed Surveys
│   │   │   ├── quotations.tsx               # Quotations Desk & Approval Statuses
│   │   │   └── profile.tsx                  # Engineer Profile, Sync Status, Signout
│   │   ├── survey/
│   │   │   └── [leadId].tsx                 # Complete 4-Tab P3 Site Survey Screen
│   │   ├── prepare-quote/
│   │   │   └── [leadId].tsx                 # Complete CPQ Quotation Preparation Screen
│   │   └── quote-preview/
│   │   │   └── [quoteId].tsx                # 5-Page PDF Viewer, WhatsApp Dispatch
│   └── (admin)/
│       ├── _layout.tsx                      # Admin Bottom Tab Navigator
│       └── (tabs)/
│           ├── dashboard.tsx                # High-level metrics & pipeline status
│           ├── approvals.tsx                # Admin Quotation Approvals Desk
│           ├── leads.tsx                    # Organization Lead Directory
│           └── inventory.tsx                # Live Warehouse Stock Overview
├── src/
│   ├── components/                          # Reusable UI component library
│   │   ├── common/                          # Button, Input, Card, Badge, Header
│   │   ├── survey/                          # TabGeneral, TabElectrical, TabSolar, TabStructural
│   │   ├── quotation/                       # BomLineItemRow, PresetSelector, FinancialSummary
│   │   └── pdf/                             # HeadlessCanvasPdf, QuotationPdfViewer
│   ├── stores/                              # Zustand State Stores
│   │   ├── useAuthStore.ts                  # User session, role, tenant, offline sync
│   │   ├── useSurveyStore.ts                # Active survey form state & local persistence
│   │   ├── useQuotationStore.ts             # Active quotation state & invariant calculations
│   │   └── useNotificationStore.ts          # Realtime alerts & deep-linking
│   ├── services/                            # Shared Firebase Data Layer
│   │   ├── crmService.ts                    # Lead queries, survey mutations, activity logs
│   │   ├── quotationService.ts              # Quotation CRUD, atomic numbering, approvals
│   │   ├── quotationCalculator.ts           # Math calculations & invariant verification
│   │   ├── quotationPdfService.ts           # 5-Page canvas PDF compiler & file exporter
│   │   └── locationService.ts               # GPS capture with high-accuracy fallbacks
│   └── config/
│       ├── firebase.ts                      # Multi-tenant Firebase SDK instance with AsyncStorage
│       └── constants.ts                     # Colors, presets, tenant defaults
└── assets/
    └── quotation-template/                  # page1.png, page2.jpg, page3.jpg, page4.jpg, page5.jpg
```

---

## 2. Navigation Flow & Role-Based Routing

```mermaid
flowchart TD
    A["App Startup (_layout.tsx)"] --> B{"Firebase Auth State"}
    B -- Unauthenticated --> C["(auth)/login.tsx"]
    B -- Authenticated --> D{"Role Detection"}
    
    D -- Role: TECHNICAL --> E["(technician)/(tabs)/assignments.tsx"]
    D -- Role: ADMIN / MANAGER --> F["(admin)/(tabs)/approvals.tsx"]
    D -- Role: SALES --> G["(admin)/(tabs)/leads.tsx"]
    
    E --> H["P3 Site Survey Form (survey/[leadId].tsx)"]
    H --> I["Evaluate isQuotationReady"]
    I --> J["CPQ Quotation (prepare-quote/[leadId].tsx)"]
    J --> K["Submit for Admin Approval"]
    K --> L["Quote Preview & 5-Page PDF (quote-preview/[quoteId].tsx)"]
    
    F --> M["Admin Approvals Desk"]
    M -- Approve / Reject --> K
```

---

## 3. Screen-by-Screen Technical Specifications

### Screen 1: Technician Assignments Desk (`assignments.tsx`)
- **Purpose**: Displays leads assigned to the logged-in technician where Sales Order Form (P2) is complete.
- **Header Filters**: `All`, `Pending Visit`, `Survey Draft`, `Ready for Quote`.
- **Card Data**: Customer Name, Phone, Installation Address, EB Consumer Number, Proposed Capacity (e.g. `4.3 kW`), Transfer Date.
- **Actions**:
  - **"Start / Resume Site Survey"** $\rightarrow$ Navigates to `survey/[leadId].tsx`.
  - **"Call Customer"** $\rightarrow$ Opens native phone dialer (`Linking.openURL('tel:...')`).
  - **"Navigate to Site"** $\rightarrow$ Launches Google Maps / Apple Maps using site address.

### Screen 2: 4-Tab P3 Site Survey Form (`survey/[leadId].tsx`)
- **Purpose**: Field data collection across General, Electrical, Solar Plant, and Structural tabs.
- **Top Segmented Control**:
  - `General & EB` (24 fields + GPS Capture)
  - `Electrical Info` (Voltage RN, YN, BN + Neutral-Earth Safety Card)
  - `Solar Plant` (Hardware mounting locations & cable lengths)
  - `Structural & Roof` (Shadow-free area, roof condition, tilt angle)
- **Offline Draft Saving**: Automatically saves draft every 30 seconds or on tab switch to AsyncStorage.
- **Submit Action**:
  - Validates `proposedPlantCapacity`.
  - Prompts confirmation: `"Complete Site Survey and mark lead as Quotation Ready?"`.
  - Sets `siteSurveyFormStatus = 'COMPLETED'` $\rightarrow$ Redirects to Quotation Preparation.

### Screen 3: CPQ Quotation Preparation (`prepare-quote/[leadId].tsx`)
- **Purpose**: Equipment configuration, line item adjustments, discount management, and margin calculation.
- **Sections**:
  1. **Customer & Plant Summary Card**: Pre-filled from P2 and P3 (editable town, consumer #, plant size, phase).
  2. **Preset Loader Bar**: One-tap button **"Load Official 10 BOM Presets"** + **"Add Custom Line Item"**.
  3. **Editable BOM Item Cards**: Product Name, Description, HSN Code, Quantity, Unit Price, Discount (%), Tax Rate (12% / 18% / 13.8%), Live Stock Availability Badge.
  4. **Financial Breakdown Sticky Bar**:
     - Subtotal (Raw Total)
     - Total Discount
     - Taxable Base
     - Total Tax (Composite 13.8% or itemized)
     - Grand Total
     - Central Subsidy (PM Surya Ghar: ₹78,000) & State Subsidy (₹22,000)
     - **Net Customer Investment**
- **Actions**:
  - **"Save Draft Quote"**: Saves with `status: 'DRAFT'`.
  - **"Submit for Admin Approval"**: Validates math $\rightarrow$ sets `status: 'PENDING_ADMIN_APPROVAL'` $\rightarrow$ emits notification $\rightarrow$ opens Preview.

### Screen 4: Proposal Preview & PDF Generation (`quote-preview/[quoteId].tsx`)
- **Purpose**: Renders the complete official 5-page PDF proposal with dynamic coordinate overlays.
- **Features**:
  - Multi-page carousel preview of the 5 rendered pages.
  - Verification badge showing approval status (`PENDING_APPROVAL`, `APPROVED`, `CHANGES_REQUESTED`).
  - If `CHANGES_REQUESTED`: Banner with Admin review notes and a **"Revise Quotation"** button.
  - If `APPROVED`:
    - **"Share on WhatsApp"**: Shares PDF with pre-written message: `"Dear [Name], here is your official solar proposal from Videep Solar Systems..."`.
    - **"Download PDF"**: Saves PDF to device downloads folder.

### Screen 5: Admin Approvals Desk (`approvals.tsx`)
- **Purpose**: Mobile interface for Owners and Admins to review pending quotations without opening a desktop computer.
- **List View**: Displays all quotes where `status == 'PENDING_ADMIN_APPROVAL'`, sorted by submission timestamp.
- **Detail Modal**:
  - Complete financial summary and margin analysis.
  - Equipment BOM schedule.
  - Link to view technician's P3 survey data.
- **Actions**:
  - **"Approve Proposal"** (Green button with biometric or confirmation prompt).
  - **"Request Revision"** (Opens modal to enter feedback).
  - **"Reject Proposal"** (Red button with required rejection reason).

---

## 4. State Management Architecture (Zustand + AsyncStorage)

```typescript
// Example: useSurveyStore.ts architecture
interface SurveyState {
  activeLeadId: string | null;
  formData: Partial<SiteSurveyChecklistData>;
  isDirty: boolean;
  isSaving: boolean;
  lastSyncedAt: string | null;
  
  // Actions
  initSurvey: (lead: Lead) => void;
  updateField: <K extends keyof SiteSurveyChecklistData>(key: K, value: SiteSurveyChecklistData[K]) => void;
  captureGpsLocation: () => Promise<void>;
  saveDraftLocally: () => Promise<void>;
  submitSurveyToFirestore: (currentUser: User) => Promise<Lead>;
  clearSurvey: () => void;
}
```

- **Persistence Layer**: All active drafts are mirrored in AsyncStorage key `@videep_survey_draft_${leadId}`.
- **Offline Resilience**: Even if the technician terminates the app or loses power on a rooftop, 100% of inputted fields are restored on relaunch.

---

## 5. Required Expo SDK 58 Dependencies

The following packages are verified compatible with Expo SDK 58, React 19, and React Native 0.88:

| Package Name | Purpose | Installation Command |
| :--- | :--- | :--- |
| `expo-location` | Rooftop GPS capture (`latitude`, `longitude`) | `npx expo install expo-location` |
| `expo-print` | PDF generation from canvas / HTML template | `npx expo install expo-print` |
| `expo-sharing` | Native share sheet for WhatsApp proposal dispatch | `npx expo install expo-sharing` |
| `expo-file-system`| Local storage management for PDF binary blobs | `npx expo install expo-file-system` |
| `lucide-react-native` | UI iconography across tabs and forms | Already installed |
| `zustand` | Lightweight reactive state management | Already installed |
| `@react-native-async-storage/async-storage` | Offline-first session & draft persistence | Already installed |

---

## 6. Implementation Milestones

```
Milestone 1: Navigation Skeleton & Technician Assignments List (Days 1–2)
Milestone 2: 4-Tab P3 Site Survey Form & GPS Integration (Days 3–4)
Milestone 3: CPQ Quotation Engine & 10 BOM Presets (Days 5–6)
Milestone 4: 5-Page High-Res PDF Generator & WhatsApp Sharing (Days 7–8)
Milestone 5: Admin Approvals Desk & In-App Notifications (Days 9–10)
Milestone 6: End-to-End Field Verification & Offline Testing (Days 11–12)
```
