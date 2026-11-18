# Videep Mobile Ecosystem — Phase 2: Navigation Architecture & Screen Hierarchy

**Document Reference:** `DOC-VIDEEP-MOB-P2-01`  
**System:** Expo Router File-Based Routing & Navigation Hierarchy  
**Target Mobile App Location:** `software/mobile-app/`  
**Target Expo Architecture:** Expo SDK 52 LTS / React Native 0.76+ / Expo Router v4  
**Date:** November 2026  

---

## 1. Executive Summary & Routing Philosophy

The Videep Solar mobile application utilizes **Expo Router v4** (file-based navigation built on top of React Navigation v7). It enforces strict role-based separation between two core mobile roles:
1. **Admin / Management Stack (`(admin)`)**: Comprehensive operational visibility, technician telemetry monitoring, quotation approvals/rejections, and warehouse stock verification.
2. **Technician / Field Engineer Stack (`(tech)`)**: Work order execution, on-site geolocation, site survey checklists (Phase 3), camera photo capture, and field quotation estimation.

Both roles share common authentication, splash, and modal screens, but maintain separate bottom-tab navigators to avoid cognitive clutter and prevent unauthorized state access.

---

## 2. Directory Layout & Route Tree

The route directory structure inside `software/mobile-app/app/` is partitioned as follows:

```
software/mobile-app/app/
├── _layout.tsx                     # Global Root Layout (Providers: Auth, QueryClient, Toast, Theme)
├── index.tsx                       # App Entry Router (Splash -> Session Check -> Route Switcher)
├── (auth)/                         # Unauthenticated Authentication Group
│   ├── _layout.tsx                 # Stack Layout for Auth Screens
│   ├── login.tsx                   # Brand Login Screen (Email/Password + Validation)
│   └── forgot-password.tsx         # Password Reset Screen via Firebase Auth
├── (admin)/                        # Authenticated Administrator / Manager Group
│   ├── _layout.tsx                 # Role Guard + Bottom Tabs Navigator
│   ├── index.tsx                   # Redirects to / (admin)/(tabs)/dashboard
│   └── (tabs)/
│       ├── _layout.tsx             # 4-Tab Bottom Navigation Configuration
│       ├── dashboard.tsx           # Admin Executive KPI Dashboard
│       ├── assignments.tsx         # All Technician Jobs & Active Site Monitoring
│       ├── surveys.tsx             # Site Surveys Audit & Engineering Review
│       ├── quotations.tsx          # Quotations Review & Approval/Rejection Desk
│       └── inventory.tsx           # Multi-Warehouse Stock Availability Viewer
├── (tech)/                         # Authenticated Technician / Field Engineer Group
│   ├── _layout.tsx                 # Role Guard + Bottom Tabs Navigator
│   ├── index.tsx                   # Redirects to / (tech)/(tabs)/jobs
│   └── (tabs)/
│       ├── _layout.tsx             # 4-Tab Bottom Navigation Configuration
│       ├── jobs.tsx                # Assigned Jobs Queue (Proximity & Status Filter)
│       ├── surveys.tsx             # Active Surveys & Drafts
│       ├── quotations.tsx          # Prepared Quotations & Approval Tracker
│       └── profile.tsx             # Technician Profile, Network Status & Sync Settings
├── jobs/                           # Dynamic Job Execution Stack (Shared/Authorized)
│   ├── [id]/
│   │   ├── _layout.tsx             # Job Detail Header Layout with Back Button
│   │   ├── index.tsx               # Customer Details & Site Location Summary
│   │   ├── sales-order-form.tsx    # Phase 2 Review / Edit (where authorized)
│   │   ├── site-survey.tsx         # Phase 3 Multi-Step Site Survey Checklist
│   │   ├── camera.tsx              # On-Site Photo Capture & Inspection Module
│   │   └── prepare-quote.tsx       # In-Field Solar CPQ Quotation Preparer
├── modals/                         # Global Modals & Bottom Sheets
│   ├── conflict-resolution.tsx     # TNEB Bill vs CRM Conflict Resolution Sheet
│   ├── signature-pad.tsx           # Digital Customer Delivery / Handover Signature
│   ├── photo-viewer.tsx            # High-Resolution Pinch-to-Zoom Photo Inspector
│   └── sync-status.tsx             # Offline Queue & Sync Progress Inspector
└── +not-found.tsx                  # 404 Fallback Screen
```

---

## 3. Application Startup Sequence & State Machine

```mermaid
stateDiagram-v2
    [*] --> Startup: App Boot
    Startup --> Splash: Display Videep Logo Splash Screen
    Splash --> Animation: Play Branded Solar Pulse Animation
    Animation --> SessionCheck: Firebase Auth onAuthStateChanged()
    
    SessionCheck --> LoginScreen: No Session / Invalid Token
    SessionCheck --> UserDocFetch: Session Found (auth.currentUser != null)
    
    UserDocFetch --> InactiveAccount: active == false
    InactiveAccount --> LoginScreen: Display "Account Suspended" Toast
    
    UserDocFetch --> RoleRouter: Profile Loaded (users/{uid})
    
    RoleRouter --> AdminGroup: role == 'ADMIN' or 'MANAGER'
    RoleRouter --> TechGroup: role == 'TECHNICAL'
    RoleRouter --> FallbackGroup: role == 'SALES' or Other
    
    LoginScreen --> Authenticating: Submit Credentials
    Authenticating --> SessionCheck: Auth Successful
```

### 3.1 Startup Step Details
1. **Videep Splash Screen**: Renders the crisp Videep Solar Systems brand logo (`#0B192C` navy typography with `#F59E0B` solar ray crest) on a clean `#F8FAFC` background.
2. **Branded Loading Animation**: Smooth CSS/Reanimated solar pulse (sun icon expanding with rotating ray accents) conveying active initialization.
3. **Firebase Session Verification**: Invokes `auth.currentUser` with persistent storage check (`AsyncStorage`).
4. **Conditional Route Switching**:
   - If unauthenticated $\to$ redirect to `/(auth)/login`.
   - If authenticated as `ADMIN` or `MANAGER` $\to$ redirect to `/(admin)/(tabs)/dashboard`.
   - If authenticated as `TECHNICAL` $\to$ redirect to `/(tech)/(tabs)/jobs`.
   - If account is marked `active: false` in Firestore $\to$ force `signOut()` and display error alert.

---

## 4. Role-Based Navigation Specification

### 4.1 Admin Bottom-Tab Navigation (`/(admin)/(tabs)/_layout.tsx`)

| Tab Index | Route Name | Screen File | Tab Label | Lucide Icon | Active Color |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **1** | `dashboard` | `dashboard.tsx` | Dashboard | `LayoutDashboard` | `#F59E0B` |
| **2** | `assignments` | `assignments.tsx` | Assignments | `Users` | `#F59E0B` |
| **3** | `surveys` | `surveys.tsx` | Surveys | `ClipboardCheck` | `#F59E0B` |
| **4** | `quotations` | `quotations.tsx` | Approvals | `FileText` | `#F59E0B` |
| **5** | `inventory` | `inventory.tsx` | Stock | `Boxes` | `#F59E0B` |

- **Header Bar**: Branded Navy Header (`#0B192C`) featuring tenant location selector, offline sync pill, and admin avatar.
- **Badge Counter**: Approvals tab displays a dynamic badge indicator reflecting count of quotations in `PENDING_ADMIN_APPROVAL` status.

---

### 4.2 Technician Bottom-Tab Navigation (`/(tech)/(tabs)/_layout.tsx`)

| Tab Index | Route Name | Screen File | Tab Label | Lucide Icon | Active Color |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **1** | `jobs` | `jobs.tsx` | My Jobs | `Briefcase` | `#F59E0B` |
| **2** | `surveys` | `surveys.tsx` | Surveys | `Compass` | `#F59E0B` |
| **3** | `quotations` | `quotations.tsx` | Quotations | `FileSpreadsheet` | `#F59E0B` |
| **4** | `profile` | `profile.tsx` | Profile | `UserCircle` | `#F59E0B` |

- **Header Bar**: Clean white header (`#FFFFFF`) with location breadcrumb, active job status chip, and offline sync indicator pill.
- **Badge Counter**: My Jobs tab displays a dynamic count of jobs in `ASSIGNED` or `VISIT_SCHEDULED` status awaiting technician action.

---

## 5. Screen Hierarchy Matrix

```mermaid
graph LR
    subgraph Public ["Public / Startup"]
        S[Splash Screen]
        L[Login Screen]
        FP[Forgot Password]
    end

    subgraph AdminStack ["Admin Navigation Stack"]
        AD[Admin Dashboard]
        AA[Assignments Monitor]
        AS[Surveys Audit]
        AQ[Quotation Approvals]
        AI[Inventory Stock View]
    end

    subgraph TechStack ["Technician Navigation Stack"]
        TJ[Assigned Jobs Queue]
        TS[Surveys List & Drafts]
        TQ[My Prepared Quotes]
        TP[Technician Profile & Sync]
    end

    subgraph JobDetailStack ["Job Execution Stack"]
        JD[Job & Customer Overview]
        SOF[Sales Order Form P2 Review]
        SS[Site Survey Checklist P3]
        CAM[Site Camera & Photos]
        PQ[Prepare Quotation CPQ]
    end

    L --> AD
    L --> TJ
    AA --> JD
    TJ --> JD
    JD --> SOF
    JD --> SS
    JD --> CAM
    JD --> PQ
    AQ --> PQ
```

---

## 6. Deep Linking & Notification Route Mapping

The mobile app configures Expo Router deep linking to route push notifications directly to relevant screens:

| Push Notification Type | Firestore Event | Deep Link Path | Resulting Screen |
| :--- | :--- | :--- | :--- |
| `LEAD_ASSIGNED` | Lead assigned to Tech | `videep://jobs/{leadId}` | Job Overview Screen |
| `SURVEY_REQUESTED` | Survey assigned to Tech | `videep://jobs/{leadId}/site-survey` | Phase 3 Survey Wizard |
| `QUOTATION_APPROVAL` | Quote submitted to Admin | `videep://(admin)/(tabs)/quotations` | Approval Review Desk |
| `QUOTATION_APPROVED` | Quote approved by Admin | `videep://(tech)/(tabs)/quotations` | Quotation Detail View |
| `QUOTATION_REJECTED` | Changes requested | `videep://jobs/{leadId}/prepare-quote` | Quote Editor with Notes |
