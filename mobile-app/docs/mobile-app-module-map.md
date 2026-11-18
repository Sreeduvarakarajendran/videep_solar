# Videep Business Ecosystem — Phase 1: Mobile App Module Map

**Document Reference:** `DOC-VIDEEP-MOB-04`  
**System:** Videep Solar React Native Mobile Application (Expo)  
**Target Mobile App Location:** `software/mobile-app/`  
**Analysis Date:** November 2026  
**Target Users:** Field Sales Executives, Site Survey Engineers, Warehouse/Dispatch Operators, and Regional Managers  

---

## 1. Mobile Application Architectural Overview

The mobile application is designed specifically for **field mobility, on-site telemetry, offline data entry, and camera/GPS integration**. Rather than duplicating desktop-heavy administrative features (such as bulk imports, raw ledger exports, or permission matrix manipulation), the mobile app focuses on high-speed, role-specific field workflows.

### 1.1 Role-Based Mobile Navigation Hierarchy

```mermaid
graph TD
    App[Mobile App Entry] --> Auth[Authentication Screen]
    Auth --> RoleCheck{User Role}
    
    RoleCheck -->|SALES| SalesNav[Sales Representative Stack]
    RoleCheck -->|TECHNICAL| TechNav[Site Survey Engineer Stack]
    RoleCheck -->|INVENTORY / DISPATCH| OpsNav[Operations & Dispatch Stack]
    RoleCheck -->|ADMIN / MANAGER| MgrNav[Management Dashboard Stack]
    
    SalesNav --> S1[My Leads & Pipeline]
    SalesNav --> S2[Follow-up Scheduler]
    SalesNav --> S3[Sales Order Form P2]
    SalesNav --> S4[PDF Extractor]
    SalesNav --> S5[Transfer to Technical]
    
    TechNav --> T1[Assigned Surveys]
    TechNav --> T2[GPS & Site Telemetry]
    TechNav --> T3[Site Survey Checklist P3]
    TechNav --> T4[Roof & Panel Camera Upload]
    
    OpsNav --> O1[Dispatch Orders]
    OpsNav --> O2[Serial Barcode Scanner]
    OpsNav --> O3[Customer Delivery Sign-off]
    
    MgrNav --> M1[KPI Telemetry]
    MgrNav --> M2[Approvals & Alerts]
```

---

## 2. Module 1: Sales Representative Mobile Module

### 2.1 Target Persona & Objective
Field Sales Representatives traveling across districts (Coimbatore, Chennai, Palani, Madurai, Pollachi, Ooty) meeting property owners, capturing initial requirements, inspecting electricity bills, and finalizing Phase 2 Sales Order Forms.

### 2.2 Screen Inventory & Functional Specifications

#### Screen 1.1: Sales Dashboard & Quick Capture
- **Purpose**: At-a-glance performance metrics and rapid prospect acquisition.
- **Widgets**:
  - Daily KPI chips: Total Leads, Follow-ups Scheduled Today, Overdue Follow-ups, Leads Ready for Transfer.
  - Floating Action Button (FAB): `+ Quick Lead`.
- **Inputs for Quick Lead**: Customer Name, Phone (10 digits), City dropdown, System Interest (Residential 3kW, Commercial 10kW, etc.), Estimated Value.
- **Hardware Integration**: Contacts picker (`expo-contacts`) to import phonebook contacts into CRM leads with 1 tap.
- **Offline Capability**: Leads captured offline are saved to local SQLite/AsyncStorage and queued for automatic background sync.

#### Screen 1.2: My Leads List & Kanban
- **Purpose**: Filterable lead management pipeline assigned to `currentUser.uid`.
- **Controls**:
  - Filter by Temperature (`HOT`, `WARM`, `COLD`) and Status (`NEW`, `ASSIGNED`, `CONTACTED`, `FOLLOW_UP`, `QUALIFIED`).
  - Search bar by Customer Name, Phone Number, or City.
  - Lead Card: Customer Name, Phone, Location chip, Temperature badge, P2/P3 status pills, 1-tap Call button, 1-tap WhatsApp button.

#### Screen 1.3: Follow-Up Call & Activity Logger
- **Purpose**: Managing daily calls and recording meeting outcomes.
- **Actions**:
  - Direct native dialer trigger (`Linking.openURL('tel:${lead.phone}')`).
  - WhatsApp chat trigger (`Linking.openURL('whatsapp://send?phone=91${lead.phone}')`).
  - Post-call prompt: Record call remarks, update status, and schedule the next follow-up date/time.

#### Screen 1.4: Electricity Service PDF Upload & Extraction Preview
- **Purpose**: Uploading the consumer's TNEB/TANGEDCO statement.
- **Controls**:
  - Document picker (`expo-document-picker`) accepting `.pdf` documents up to 25 MB.
  - Parsing indicator showing status (`UPLOADED` -> `PROCESSING` -> `EXTRACTED`).
  - Extraction Preview: Sanctioned Load, Phase (1 or 3), Consumer Number, Average Monthly Consumption, Solar Eligibility Assessment.
  - Conflict Resolution Bottom Sheet: Highlights discrepancies between PDF data and Lead data, allowing field reps to select correct values with single taps.

#### Screen 1.5: Phase 2 Sales Order Form Wizard
- **Purpose**: Complete Phase 2 form data required for Technical handover.
- **Inputs**:
  - Solar Plant Capacity (Mandatory, e.g. "5 kWp").
  - Panel Make, Watts & Count.
  - Inverter Make & Model.
  - Structure Roof Type (RCC Flat, Tin Shed, Elevated).
  - Total Estimated Project Cost & MNRE Subsidy amount.
- **Validations**: Enforces required fields before allowing status transition to `COMPLETED`.
- **Transfer Action**: Once completed, enables `Transfer to Technical Team` button, prompting for target engineer selection and handover notes.

---

## 3. Module 2: Field Site Survey Engineer Mobile Module

### 3.1 Target Persona & Objective
Technical Engineers visiting physical installation sites to evaluate rooftop conditions, measure electrical distribution boards, test earthing resistance, and upload site photos.

### 3.2 Screen Inventory & Functional Specifications

#### Screen 2.1: Assigned Surveys Queue
- **Purpose**: List of leads transferred to `currentUser.uid` for Phase 3 Site Survey.
- **Features**:
  - Sorted by proximity (using current GPS location) or scheduled survey date.
  - Status indicators: `NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`.
  - 1-tap Navigation button: Opens Google Maps / Apple Maps turn-by-turn directions to the site address (`Linking.openURL('https://maps.google.com/?q=${encodeURIComponent(lead.address)}')`).

#### Screen 2.2: GPS & Geo-Telemetry Capture
- **Purpose**: Verify surveyor presence and record exact rooftop coordinates for solar irradiance simulation.
- **Hardware Integration**:
  - `expo-location` high-accuracy GPS capture.
  - Automatic recording of `latitude`, `longitude`, `altitude`, and accuracy radius (meters).
  - Mock location / Fake GPS detection to prevent fraudulent surveys.

#### Screen 2.3: Phase 3 Site Survey Form (Multi-Section Accordion)
- **Purpose**: Complete technical data entry compliant with the **Strict Non-Invention Rule**.
- **Section A: Electrical Panel & DISCOM Connection**:
  - Sanctioned Load (kW), Meter Number, Existing Phase (Single/Three).
  - Multi-meter Voltages: Red-Neutral ($V_{RN}$), Yellow-Neutral ($V_{YN}$), Blue-Neutral ($V_{BN}$), Neutral-Earth ($V_{NE}$).
  - Toggles: Name Transfer Required? Load Enhancement Required? Phase Enhancement Required?
- **Section B: Rooftop Structural Evaluation**:
  - Roof Type (RCC Flat Slab, Tin Shed, Clay Tile, Ground Mount).
  - Total Shadow-Free Area (Sq. Ft.), Parapet Wall Height (Feet), Building Height / Floors.
  - Structural Integrity, Water Tap Access for Panel Cleaning, Crane Access.
- **Section C: Cable Runs & Balance of System (BOS)**:
  - Distance: Solar Array to DCDB (meters).
  - Distance: DCDB to Inverter (meters).
  - Distance: Inverter to ACDB (meters).
  - Distance: ACDB to Main Electricity Meter (meters).
  - Distance: Lightning Arrester to Earth Pit (meters).
- **Validations**: If values are unmeasured, they remain blank (no synthetic defaults). Proposed Plant Capacity is mandatory for `COMPLETED` submission.

#### Screen 2.4: Site Survey Camera & Photo Inspector
- **Purpose**: Capturing photo documentation for the engineering design desk.
- **Hardware Integration**:
  - Camera access via `expo-camera` or `expo-image-picker`.
  - Mandatory photo categories:
    1. Overall Rooftop Panorama (North-South orientation).
    2. Shading Obstacles (Trees, Water Tanks, Neighboring Buildings).
    3. Main Electricity Meter & TANGEDCO Service Box.
    4. Proposed Inverter Mounting Wall.
    5. Earthing Pit Location.
  - Client-side image compression (`expo-image-manipulator`): Scales down 48MP raw images to 1600px width (~600 KB JPEG) before upload to save mobile data.
  - Offline photo queue: Photos taken without internet connection are cached locally and uploaded sequentially when connectivity returns.

---

## 4. Module 3: Field Operations, Logistics & Dispatch Module

### 4.1 Target Persona & Objective
Warehouse dispatch supervisors and field delivery technicians delivering panels and inverters to customer sites.

### 4.2 Screen Inventory & Functional Specifications

#### Screen 3.1: Active Dispatches List
- Displays pending and in-transit delivery shipments linked to `salesOrders`.
- Filter by Delivery Date, Transporter, and Customer Site Location.

#### Screen 3.2: Barcode / QR Serial Number Scanner
- **Hardware Integration**: `expo-barcode-scanner` / `camera` utilizing device camera.
- **Functionality**:
  - Scans individual serial numbers of solar panels and inverters during vehicle unloading.
  - Matches scanned serials against the Sales Order BOM to prevent wrong model dispatches.
  - Commits verified serials to the `dispatches` Firestore record.

#### Screen 3.3: Digital Delivery Sign-Off & KYC Collection
- Customer on-site receipt confirmation.
- **Features**:
  - Digital signature pad (`react-native-signature-canvas`).
  - Photo capture of installed delivery at customer premises.
  - OTP verification sent to registered customer mobile.

---

## 5. Module 4: Manager & Admin Mobile Overview Module

### 5.1 Target Persona & Objective
Solar Business Owners, Regional Heads, and Sales Managers needing real-time operational visibility while away from the desktop terminal.

### 5.2 Screen Inventory & Functional Specifications

#### Screen 4.1: Executive KPI Dashboard
- Daily incoming leads by location (Coimbatore, Chennai, Palani, Madurai, Pollachi, Ooty).
- Pipeline conversion funnel (New -> Contacted -> Surveyed -> Quoted -> Won).
- Total receivables outstanding and payments collected today.

#### Screen 4.2: Quotation Approval Desk
- List of high-value or discounted solar quotations awaiting management sign-off (`PENDING_ADMIN_APPROVAL`).
- Inspect BOM line items, system capacity, profit margin, and discount percentage.
- 1-tap `Approve` or `Request Changes` with feedback notes.

---

## 6. Device Hardware & Permissions Matrix

| Hardware Capability | Expo Module | Required Permission | Justification |
| :--- | :--- | :--- | :--- |
| **Camera** | `expo-camera`, `expo-image-picker` | `CAMERA` | Rooftop survey photos, meter board inspection, serial barcode scanning |
| **GPS Geolocation** | `expo-location` | `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` | Surveyor site presence verification, rooftop coordinate tagging |
| **Document Picker** | `expo-document-picker` | `READ_EXTERNAL_STORAGE` | Uploading TNEB Electricity Bill PDFs |
| **File System** | `expo-file-system` | Native FS access | Offline survey caching, compressed photo storage |
| **Push Notifications** | `expo-notifications` | `POST_NOTIFICATIONS` | Real-time alerts for lead transfers and quote approvals |
| **Phone Dialer / URL** | `expo-linking` | None (OS Intent) | 1-tap phone calls and WhatsApp messaging to leads |
| **Device Contacts** | `expo-contacts` | `READ_CONTACTS` (Optional) | Rapid contact import for walk-in lead capture |
