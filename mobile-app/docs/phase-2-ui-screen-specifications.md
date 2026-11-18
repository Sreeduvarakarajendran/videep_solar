# Videep Mobile Ecosystem — Phase 2: UI Screen Specifications

**Document Reference:** `DOC-VIDEEP-MOB-P2-02`  
**System:** Complete Screen-by-Screen UI/UX Specifications  
**Target Mobile App Location:** `software/mobile-app/`  
**Design Standard:** Mobile-First, Touch-Optimized ($\ge 44\text{pt}$), High-Contrast Outdoor Solar Visibility  
**Date:** November 2026  

---

## 1. Startup & Authentication Screens

### Screen S1: Brand Splash & Animated Loading Screen
- **Route**: `app/index.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
|                                                             |
|                                                             |
|                        [ VIDE€P ]                           |
|                    SOLAR SYSTEMS PVT LTD                    |
|                                                             |
|                         ( * )                               |
|                [ Solar Ray Loading Pulse ]                  |
|                                                             |
|            Initializing Enterprise Cloud Session...         |
|                                                             |
|                                         v1.0.0 (Build 42)   |
+-------------------------------------------------------------+
```
- **Component Breakdown**:
  - `Background`: Crisp Slate 50 (`#F8FAFC`).
  - `LogoAsset`: Centered Videep Solar brand mark with deep navy (`#0B192C`) typography and solar amber (`#F59E0B`) sunbeam crest.
  - `LoadingIndicator`: Reanimated animated circular solar pulse: smooth expansion and contraction of amber rays ($360^\circ$ rotation).
  - `StatusText`: Small caption (`12pt`, Slate 500 `#64748B`) updating from *"Checking session..."* to *"Syncing permissions..."*.
- **State Logic**:
  - `onAuthStateChanged` listens for Firebase session.
  - If token valid $\to$ fetches `users/{uid}` profile and transitions to role root within 400ms.
  - If unauthenticated $\to$ smoothly fades into `/(auth)/login`.

---

### Screen S2: Brand Login Screen
- **Route**: `app/(auth)/login.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
|                                                             |
|                    [ VIDE€P SOLAR LOGO ]                    |
|                     Enterprise Mobile 2.0                   |
|                                                             |
|  +-------------------------------------------------------+  |
|  | Corporate Email Address                               |  |
|  | [ @ ] technician@videepsolar.com                      |  |
|  +-------------------------------------------------------+  |
|                                                             |
|  +-------------------------------------------------------+  |
|  | Password                                              |  |
|  | [ * ] ********************                     [Show] |  |
|  +-------------------------------------------------------+  |
|                                                             |
|                          [ Forgot Password? ]               |
|                                                             |
|  +-------------------------------------------------------+  |
|  |              [ SIGN IN TO SYSTEM -> ]                 |  |
|  +-------------------------------------------------------+  |
|                                                             |
|  [!] Protected by Videep Enterprise Role-Based Access       |
+-------------------------------------------------------------+
```
- **Inputs & Interactions**:
  - `Email Input`: Autocapitalize `none`, keyboard type `email-address`, clear button enabled.
  - `Password Input`: Secure text entry with eye-toggle icon for password visibility.
  - `Sign In Button`: High-contrast Solar Amber (`#F59E0B`) background with bold deep navy text (`#0B192C`). Height `52pt` (exceeds $44\text{pt}$ touch minimum).
  - `Error State`: Displays floating banner in Rose 100 (`#FFE4E6`) with red border (`#EF4444`) on invalid credentials or suspended accounts.
- **Role Routing Post-Login**:
  - Role `ADMIN` or `MANAGER` $\to$ `/(admin)/(tabs)/dashboard`
  - Role `TECHNICAL` $\to$ `/(tech)/(tabs)/jobs`
  - Role `SALES` $\to$ Authorized Sales Stack

---

## 2. Administrator & Manager Screens (`/(admin)`)

### Screen A1: Admin Executive KPI Dashboard
- **Route**: `app/(admin)/(tabs)/dashboard.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| [=] Videep Enterprise        [Coimbatore Hub v]  [(o) Online]
+-------------------------------------------------------------+
| Welcome, Sreeduvāraka (Admin)               Nov 03, 2026    |
|                                                             |
| +-------------------------+     +-------------------------+ |
| | TOTAL LEADS             |     | SURVEYS PENDING         | |
| | 13                      |     | 4                       | |
| | +12% this month         |     | 2 assigned today        | |
| +-------------------------+     +-------------------------+ |
| +-------------------------+     +-------------------------+ |
| | PENDING APPROVALS       |     | KWp INSTALLED           | |
| | 2  (Needs Action!)      |     | 48.5 kWp                | |
| | Rs 8,40,000 value       |     | Target: 60 kWp          | |
| +-------------------------+     +-------------------------+ |
|                                                             |
| ACTIVE TECHNICIAN DISPATCHES                                |
| +---------------------------------------------------------+ |
| | Prem (Technician) - Palani Site               [ACTIVE]  | |
| | Currently conducting Phase 3 Survey for Vinothkumar     | |
| +---------------------------------------------------------+ |
| | Amit Sharma (Tech) - Coimbatore North         [IDLE]    | |
| | Next survey scheduled at 2:30 PM                        | |
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
| [Dashboard]  [Assignments]  [Surveys]  [Approvals]  [Stock] |
+-------------------------------------------------------------+
```
- **Features & Mobile Conversions**:
  - Location Dropdown: Supports dynamic location switching (All Locations, Coimbatore, Chennai, Palani, Madurai, Pollachi, Ooty).
  - Aggregation Cards: 2-column responsive grid displaying active lead counts, pending surveys, quotation approval queue, and installed capacity.
  - Active Technician Monitor: Live summary showing field status of deployed technicians.

---

### Screen A2: Technician Assignments & Telemetry Monitor
- **Route**: `app/(admin)/(tabs)/assignments.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| Technician Monitoring & Assignments                         |
| [ Search technician or job...                             ] |
+-------------------------------------------------------------+
| FILTER: [All Techs]  [Active Now]  [Coimbatore]  [Palani]   |
+-------------------------------------------------------------+
| +---------------------------------------------------------+ |
| | PREM (Senior Field Engineer)           [2 Jobs Assigned]| |
| | Last Active: 4 mins ago (GPS: Palani Town, ±12m)        | |
| |                                                         | |
| | Active Job: LD-2026-0013 - Vinothkumar Thangavel        | |
| | Status: Phase 3 Site Survey In-Progress                 | |
| | [ View Live Progress ]        [ Call Tech ]             | |
| +---------------------------------------------------------+ |
| +---------------------------------------------------------+ |
| | AMIT SHARMA (Technical)                [1 Job Assigned] | |
| | Last Active: 28 mins ago (Coimbatore Corporation)       | |
| | Status: Survey Completed - Awaiting Quote Submission    | |
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
```
- **Interactions**:
  - Tapping a technician card expands their full daily schedule and route.
  - Direct 1-tap call button triggers native dialer to reach the field engineer immediately.

---

### Screen A3: Quotations Review & Approval Desk
- **Route**: `app/(admin)/(tabs)/quotations.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| Quotation Approvals Desk                  [ 2 Pending ]     |
| Review field proposals requiring management sign-off        |
+-------------------------------------------------------------+
| +---------------------------------------------------------+ |
| | QT-2026-0024  •  Rs 4,85,000      [NEEDS ADMIN SIGN-OFF]| |
| | Customer: R. Prabhakaran (Emerald City, Coimbatore)     | |
| | Prepared By: Prem (Technician)                          | |
| | System: 5 kWp On-Grid (Waaree 540W x 10, Growatt 5kW)   | |
| | Gross: Rs 4,85,000 | Discount: 5% | Net Tax: 13.8% GST  | |
| | Subsidy Estimated: Rs 78,000 (PM Surya Ghar)            | |
| |---------------------------------------------------------| |
| | [ View Full BOM ]                                       | |
| | [ X Reject / Changes ]           [ / APPROVE QUOTE ]   | |
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
```
- **Actions**:
  - `View Full BOM`: Opens expandable modal showing line-by-line hardware SKUs, quantities, and cost prices.
  - `Reject / Request Changes`: Opens prompt requiring mandatory reason (e.g. *"Increase structure height to 2 meters"*), updates quotation status to `CHANGES_REQUESTED`, and notifies technician.
  - `Approve Quote`: Prompts biometric/confirmation dialog, atomically updates Firestore status to `APPROVED`, unlocking customer acceptance and Sales Order generation.

---

### Screen A4: Inventory Stock Availability Viewer
- **Route**: `app/(admin)/(tabs)/inventory.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| Multi-Warehouse Stock Availability                          |
| [ Search SKU or product name...                           ] |
+-------------------------------------------------------------+
| WAREHOUSE: [ Main Central Hub v ]                           |
+-------------------------------------------------------------+
| +---------------------------------------------------------+ |
| | SOL-PNL-540-WAAREE                                      | |
| | Waaree 540W Mono PERC Solar Panel                       | |
| | Physical: 140 Nos  |  Reserved: 40 Nos                  | |
| | AVAILABLE STOCK: 100 Nos                        [IN STOCK]|
| +---------------------------------------------------------+ |
| +---------------------------------------------------------+ |
| | INV-GRW-005KW-3PH                                       | |
| | Growatt 5kW 3-Phase Grid-Tied Inverter                  | |
| | Physical: 8 Nos    |  Reserved: 6 Nos                   | |
| | AVAILABLE STOCK: 2 Nos                         [LOW STOCK]|
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
```
- **Formulas Displayed**: Directly visualizes $\text{Available} = \text{Physical} - \text{Reserved}$.
- **Stock Badges**: `IN STOCK` (Green `#10B981`), `LOW STOCK` (Amber `#F59E0B`), `OUT OF STOCK` (Red `#EF4444`).

---

## 3. Technician & Field Engineer Screens (`/(tech)`)

### Screen T1: Assigned Jobs Queue
- **Route**: `app/(tech)/(tabs)/jobs.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| My Assigned Jobs                              [(o) Online]  |
| Hello, Prem (Field Tech)                     3 Active Sites |
+-------------------------------------------------------------+
| FILTER: [All (3)]  [Pending Survey (2)]  [Quote Ready (1)]  |
+-------------------------------------------------------------+
| +---------------------------------------------------------+ |
| | [HIGH PRIORITY]  [HOT]                        3.2 km away |
| | LD-2026-0013  •  Vinothkumar Thangavel                    |
| | SF No: 30, Emerald City, Coimbatore                       |
| | System: 5 kWp Commercial Rooftop                          |
| | Phase 2 Form: [COMPLETED]                                 |
| | Phase 3 Survey: [NOT STARTED]                             |
| |---------------------------------------------------------| |
| | [ Dial Phone ]      [ Navigate (GPS) ]    [ Open Job ->]| |
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
| [My Jobs (3)]    [Surveys]    [Quotations]    [Profile]     |
+-------------------------------------------------------------+
```
- **Proximity Sorting**: Calculates real-time distance from the technician's current GPS fix to the customer site.
- **One-Tap Actions**:
  - `Dial Phone`: Triggers native phone dialer.
  - `Navigate (GPS)`: Directly opens Google Maps or Apple Maps with the customer address coordinates pre-filled.

---

### Screen T2: Job & Customer Details Hub
- **Route**: `app/jobs/[id]/index.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| [< Back] Job Details: LD-2026-0013                          |
+-------------------------------------------------------------+
| Vinothkumar Thangavel                     [HOT LEAD]        |
| 9790211303  •  Palani, Tamil Nadu                           |
|                                                             |
| PROJECT LIFECYCLE PROGRESS                                  |
| [P1: Capture] -> [P2: Order Form] -> [P3: Survey] -> [Quote]|
|    DONE              DONE               ACTIVE        NEXT  |
|                                                             |
| WORKFLOW ACTIONS:                                           |
| +---------------------------------------------------------+ |
| | 1. Phase 2 Sales Order Form              [Review Data >]| |
| | Sanctioned Load: 4 KW (3-Phase)  •  Capacity: 5 kWp       | |
| +---------------------------------------------------------+ |
| +---------------------------------------------------------+ |
| | 2. Phase 3 Site Survey Checklist        [START SURVEY >]| |
| | Status: NOT STARTED  •  Strict Non-Invention Mode         | |
| +---------------------------------------------------------+ |
| +---------------------------------------------------------+ |
| | 3. Site Photo Inspector                   [0 / 5 Photos]| |
| | Capture rooftop, meter, inverter wall & obstacles         | |
| +---------------------------------------------------------+ |
| +---------------------------------------------------------+ |
| | 4. In-Field Quotation Preparer            [Locked (P3) >]| |
| | Unlocks when Phase 3 Survey is COMPLETED                  | |
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
```

---

### Screen T3: Phase 3 Site Survey Checklist (Multi-Step Accordion Wizard)
- **Route**: `app/jobs/[id]/site-survey.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| [< Back] Phase 3: Site Survey Checklist      [Step 2 of 4]  |
| LD-2026-0013  •  Vinothkumar Thangavel                      |
+-------------------------------------------------------------+
| GPS VERIFICATION                                            |
| [x] Lat: 11.0168° N, Long: 76.9558° E (Accuracy: ±8m)       |
|                                                             |
| [v] SECTION 1: ELECTRICAL MEASUREMENTS (MANDATORY)          |
| +---------------------------------------------------------+ |
| | Red-Neutral Voltage (V_RN)                              | |
| | [ 232.5 ] Volts                                         | |
| | Yellow-Neutral Voltage (V_YN)                           | |
| | [ 229.8 ] Volts                                         | |
| | Blue-Neutral Voltage (V_BN)                             | |
| | [ 231.0 ] Volts                                         | |
| | Neutral-to-Earth Voltage (V_NE) *Must be < 3V           | |
| | [ 1.4   ] Volts                                         | |
| | TANGEDCO Meter Number                                   | |
| | [ 6627200                  ]                            | |
| +---------------------------------------------------------+ |
| [>] SECTION 2: ROOFTOP & SHADOW-FREE AREA                   |
| [>] SECTION 3: CABLE DISTANCES & BOS RUNS                   |
| [>] SECTION 4: FEASIBILITY SIGN-OFF                         |
|                                                             |
| +---------------------------------------------------------+ |
| | [ Save Draft (Offline) ]        [ Complete & Submit -> ]| |
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
```
- **Strict Non-Invention Rule**:
  - Fields left unmeasured remain completely empty in Firestore (no synthetic zeroes or guesses).
  - Neutral-to-Earth voltage ($V_{NE}$) provides visual feedback: Green if $< 3\text{V}$, Amber/Red if $\ge 3\text{V}$ with notice: *"Earthing pit upgrade required"*.

---

### Screen T4: Site Camera & Photo Inspector
- **Route**: `app/jobs/[id]/camera.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| [< Back] Site Photo Documentation           [3 / 5 Captured]|
+-------------------------------------------------------------+
| Required photos for engineering design & quotation:         |
|                                                             |
| [x] 1. Rooftop Panorama (North-South)                       |
|     [ Image Thumbnail ]    [ Retake ]    [ View Full ]      |
|                                                             |
| [x] 2. Shading Obstacles (Trees/Tanks)                      |
|     [ Image Thumbnail ]    [ Retake ]    [ View Full ]      |
|                                                             |
| [x] 3. TANGEDCO Main Meter Board                            |
|     [ Image Thumbnail ]    [ Retake ]    [ View Full ]      |
|                                                             |
| [ ] 4. Inverter Mounting Wall (Pending)                     |
|     +-------------------------------------------------+     |
|     |            [ + TAP TO OPEN CAMERA ]             |     |
|     +-------------------------------------------------+     |
|                                                             |
| [ ] 5. Earthing Pit Location (Pending)                      |
|     +-------------------------------------------------+     |
|     |            [ + TAP TO OPEN CAMERA ]             |     |
|     +-------------------------------------------------+     |
|                                                             |
| Compression: Auto-optimized (1600px, ~420KB per image)      |
| [ Upload All to Cloud Storage ]                             |
+-------------------------------------------------------------+
```

---

### Screen T5: In-Field Solar CPQ Quotation Preparer
- **Route**: `app/jobs/[id]/prepare-quote.tsx`
- **Visual Layout Wireframe**:
```
+-------------------------------------------------------------+
| [< Back] Prepare Solar Quotation                            |
| LD-2026-0013  •  Capacity: 5 kWp On-Grid                    |
+-------------------------------------------------------------+
| HARDWARE BILL OF MATERIALS (BOM)                            |
| +---------------------------------------------------------+ |
| | Solar Modules: Waaree 540W Mono PERC                    | |
| | Qty: 10 Nos  x  Rs 18,000                   Rs 1,80,000 | |
| +---------------------------------------------------------+ |
| | Inverter: Growatt 5kW 3-Phase Grid-Tied                 | |
| | Qty: 1 No    x  Rs 65,000                   Rs   65,000 | |
| +---------------------------------------------------------+ |
| | Structure: HDGI Elevated 2.5m                           | |
| | Qty: 1 Set   x  Rs 45,000                   Rs   45,000 | |
| +---------------------------------------------------------+ |
| | BOS: Cables, ACDB/DCDB, Earthing Kits       Rs   35,000 | |
| +---------------------------------------------------------+ |
|                                                             |
| FINANCIAL SUMMARY:                                          |
| Subtotal:                                     Rs 3,25,000   |
| Discount (0%):                                Rs        0   |
| Taxable Value:                                Rs 3,25,000   |
| GST (Solar Split 70:30 @ 13.8%):              Rs   44,850   |
| Grand Total:                                  Rs 3,69,850   |
| MNRE Subsidy Benefit:                       - Rs   78,000   |
| Net Cost to Customer:                         Rs 2,91,850   |
|                                                             |
| +---------------------------------------------------------+ |
| |            [ SUBMIT FOR ADMIN APPROVAL -> ]             | |
| +---------------------------------------------------------+ |
+-------------------------------------------------------------+
```
- **Validation**: Enforces quotation calculator invariants (subtotal, discount, taxable, composite GST 13.8%, grand total).
- **Submission**: Sets quotation status to `PENDING_ADMIN_APPROVAL` and dispatches notification to Administrator.

---

## 4. Common Modals & Bottom Sheets

### Modal M1: Conflict Resolution Bottom Sheet
- **Route**: `app/modals/conflict-resolution.tsx`
- **Trigger**: Displayed when extracted TNEB PDF values mismatch existing lead fields.
- **Wireframe**:
```
+-------------------------------------------------------------+
| [---] Conflict Resolution: TNEB Bill vs CRM                 |
| Please select the correct value for each discrepancy:       |
|-------------------------------------------------------------|
| Field: EB Consumer Number                                   |
| ( ) Existing Lead:  03-126-004-1200                         |
| (*) Extracted Bill: 031260043500               [Verified]   |
|-------------------------------------------------------------|
| Field: Installation Address                                 |
| (*) Existing Lead:  Emerald City, Coimbatore                |
| ( ) Extracted Bill: SF NO:30/2B4, Emerald City, Coimbatore  |
|-------------------------------------------------------------|
|            [ APPLY SELECTED VALUES TO FORMS ]               |
+-------------------------------------------------------------+
```

### Modal M2: Customer Digital Delivery Signature Pad
- **Route**: `app/modals/signature-pad.tsx`
- **Purpose**: Field delivery sign-off on hardware arrival.
- **Components**: `react-native-signature-canvas` touch surface, `Clear`, and `Save & Confirm` actions saving PNG data to Firebase Storage.
