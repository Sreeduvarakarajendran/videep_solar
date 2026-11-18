# Videep Business Ecosystem — Phase 1: Desktop-Mobile Integration Matrix

**Document Reference:** `DOC-VIDEEP-MOB-05`  
**System:** Multi-Platform Real-Time Sync & Integration Architecture  
**Target Mobile App Location:** `software/mobile-app/`  
**Analysis Date:** November 2026  
**Core Mechanism:** Cloud Firestore Unified Multi-Tenant Sync  

---

## 1. Integration Paradigm & Shared Single Source of Truth

The desktop Electron software and the Expo React Native mobile application share a **single, unified Cloud Firestore backend**. There is no intermediary sync server or secondary replication database. 

- When an action is taken on Desktop, it writes directly to Firestore.
- Mobile clients observe the mutation via Firestore real-time listeners (`onSnapshot`) or cached queries.
- When an action is taken on Mobile in the field, it writes back to the exact same Firestore collection.
- Desktop workstations reflect the changes immediately via existing React Query / Firestore listeners.

```mermaid
sequenceDiagram
    autonumber
    participant D as Desktop App (Office Admin)
    participant FS as Cloud Firestore (videep-solar)
    participant ST as Cloud Storage (Bucket)
    participant M as Mobile App (Field Engineer)

    Note over D,M: Flow 1: Lead Ingestion & Transfer to Field
    D->>FS: 1. Create Lead & Assign to Sales Rep (leads/{leadId})
    FS-->>M: 2. Real-time Snapshot fires on Mobile (assignedTo == uid)
    M->>M: 3. Displays New Lead in My Leads list

    Note over D,M: Flow 2: Field Survey & Telemetry Collection
    M->>ST: 4. Uploads 5 Compressed Site Photos (/organizations/.../photos)
    M->>FS: 5. Submits Phase 3 Site Survey (GPS, Voltages, Roof, Photo URLs)
    FS-->>D: 6. Desktop CRM updates Lead status (isQuotationReady = true)
    D->>D: 7. Desktop Quotation Engineer designs Solar BOM & CPQ Proposal
```

---

## 2. End-to-End Workflow Integration Matrices

### 2.1 Flow A: Lead Creation, Assignment & Mobile Notification
| Step | Originating Platform | User Action | Firestore Collection & Payload | Target Platform Effect |
| :---: | :--- | :--- | :--- | :--- |
| **A1** | **Desktop** | Admin/Manager creates new lead from referral or import | `leads/{leadId}`: `assignedTo: salesUid`, `status: 'ASSIGNED'` | Document persisted in Firestore |
| **A2** | **Desktop** | Notification service automatically triggers | `notifications/{notifId}`: `recipientUserId: salesUid`, `type: 'LEAD_ASSIGNED'` | Notification document created |
| **A3** | **Mobile** | Real-time listener detects assignment | Subscribed to `notifications` where `recipientUserId == auth.uid` | Mobile displays native Push/In-app Alert |
| **A4** | **Mobile** | Sales Rep opens lead in My Leads | Query `leads` where `assignedTo == auth.uid` | Lead card displayed with 1-tap call & location |

---

### 2.2 Flow B: Electricity Bill Upload, Extraction & Conflict Resolution
| Step | Originating Platform | User Action | Firestore Collection & Payload | Target Platform Effect |
| :---: | :--- | :--- | :--- | :--- |
| **B1** | **Mobile** | Sales Rep selects customer TNEB Bill PDF | Uploads file to Firebase Storage `/organizations/{orgId}/electricity-bills/` | Storage generates secure download URL |
| **B2** | **Mobile** | Client parses PDF data & calculates consumption metrics | Runs consumption averaging & conflict detection | Mobile UI presents Conflict Resolution Sheet |
| **B3** | **Mobile** | Sales Rep resolves conflicts & confirms autofill | `leads/{leadId}`: updates `serviceDetailsPdf`, `salesOrderForm` | Firestore document updated |
| **B4** | **Desktop** | Sales Manager views Lead Details | Active Lead listener receives updated payload | Lead screen instantly shows TNEB units & load |

---

### 2.3 Flow C: Phase 2 Completion & Transfer to Technical Team
| Step | Originating Platform | User Action | Firestore Collection & Payload | Target Platform Effect |
| :---: | :--- | :--- | :--- | :--- |
| **C1** | **Mobile** | Sales Rep completes Sales Order Form and taps `Transfer` | Validates mandatory capacity, name, phone, address | If valid, proceeds to atomic update |
| **C2** | **Mobile** | Backend executes `transferLeadToTechnical` | `leads/{leadId}`: `salesOrderFormStatus: 'COMPLETED'`, `technicalEngineerId: techUid`, `siteSurveyFormStatus: 'NOT_STARTED'` | Transfer record appended to `transferHistory` |
| **C3** | **Mobile** | Notification created for Site Engineer | `notifications/{notifId}`: `recipientUserId: techUid`, `type: 'LEAD_ASSIGNED'` | Alert sent to Technical Engineer |
| **C4** | **Desktop** | CRM Board updates in real-time | Kanban board column updates | Lead badge changes to `P2: Done | P3: Pending` |
| **C5** | **Mobile** | Tech Engineer opens app | Assigned Surveys tab updates with new address | Navigation button opens route to customer roof |

---

### 2.4 Flow D: On-Site Survey (Phase 3) Telemetry & Photo Submission
| Step | Originating Platform | User Action | Firestore Collection & Payload | Target Platform Effect |
| :---: | :--- | :--- | :--- | :--- |
| **D1** | **Mobile** | Tech Engineer arrives on roof, captures GPS coordinates | Reads device GPS via `expo-location` | Populates `latitude`, `longitude`, `district` |
| **D2** | **Mobile** | Engineer measures voltages and cable distances | Fills electrical and structural inputs | Strict Non-Invention Rule enforced |
| **D3** | **Mobile** | Engineer snaps 5 required site photos | Compresses via `expo-image-manipulator` and uploads to Storage | Storage returns download URLs |
| **D4** | **Mobile** | Engineer taps `Submit Survey` | `leads/{leadId}`: `siteSurveyFormStatus: 'COMPLETED'`, `isQuotationReady: true` | Lead state updated in Firestore |
| **D5** | **Desktop** | Quotation Engineer opens Quotation Builder | Query `leads` where `isQuotationReady == true` | Lead unlocked for formal Engineering Quotation |

---

### 2.5 Flow E: Quotation Approval & Customer Acceptance
| Step | Originating Platform | User Action | Firestore Collection & Payload | Target Platform Effect |
| :---: | :--- | :--- | :--- | :--- |
| **E1** | **Desktop** | Solar Engineer builds BOM & submits for approval | `quotations/{quoteId}`: `status: 'PENDING_ADMIN_APPROVAL'` | Document created in Firestore |
| **E2** | **Mobile** | Manager receives high-value approval request | Subscribed to pending quotations | Inspects margin & taps `Approve` |
| **E3** | **Mobile** | Quotation status updated to `APPROVED` | `quotations/{quoteId}`: `status: 'APPROVED'` | Instant reflection on Desktop |
| **E4** | **Desktop** | Customer accepts quote; converted to Sales Order | `salesOrders/{soId}` created; quotation locked | Prevents duplicate conversions |

---

### 2.6 Flow F: Warehouse Stock Reservation & Field Delivery Scanning
| Step | Originating Platform | User Action | Firestore Collection & Payload | Target Platform Effect |
| :---: | :--- | :--- | :--- | :--- |
| **F1** | **Desktop** | Warehouse Manager reserves inventory | Transaction reserves stock in `locationStock` | $$Available = Physical - Reserved$$ |
| **F2** | **Desktop** | Dispatch Order prepared with vehicle details | `dispatches/{dispatchId}` created | Dispatched status recorded |
| **F3** | **Mobile** | Delivery driver unloads at customer site | Scans panel & inverter barcodes via device camera | Scanned serials verified against BOM |
| **F4** | **Mobile** | Customer signs digital receipt on screen | `dispatches/{dispatchId}`: `status: 'DELIVERED'`, signature URL | Order completed; Desktop billing notified |

---

## 3. Data Sync Strategy: Real-Time vs On-Demand Matrix

To optimize mobile battery consumption, device memory, and Firebase read quota, the mobile application applies a hybrid synchronization strategy:

| Screen / Entity | Sync Mechanism | Rationale / Frequency |
| :--- | :---: | :--- |
| **Notifications** | **Real-Time (`onSnapshot`)** | Critical for immediate alerting when leads are assigned or approvals requested. |
| **My Leads List** | **On-Demand Query (`getDocs`)** | Queried on screen focus or manual pull-to-refresh to avoid continuous background listening. |
| **Active Lead Details** | **Real-Time (`onSnapshot`)** | Active while screen is open so concurrent field/desktop edits stay synchronized. |
| **Assigned Site Surveys** | **On-Demand Query (`getDocs`)** | Queried on tab focus with pull-to-refresh; cached in local state for offline access. |
| **Inventory Stock Check** | **On-Demand Query (`getDocs`)** | Real-time listeners on huge product catalogs drain battery; single-fetch lookup when needed. |
| **Manager KPI Stats** | **Cached Query (5-min TTL)** | TanStack Query caching with 5-minute stale time prevents repeated aggregation reads. |
| **Quotation Approvals** | **Real-Time (`onSnapshot`)** | Live subscription while on approval screen so manager sees requests immediately. |

---

## 4. Field-Level Schema Concordance (Desktop vs Mobile)

Every field mapped between Desktop and Mobile strictly shares identical keys, types, and validation rules:

| Field Key | Desktop React Component | Mobile React Native Component | Validation Rule |
| :--- | :--- | :--- | :--- |
| `solarPlantCapacity`| `<Input placeholder="e.g. 5 kWp" />` | `<TextInput placeholder="e.g. 5 kWp" />` | Mandatory for P2 completion |
| `latitude` / `longitude`| `<Input readOnly />` | Populated via `expo-location` API | Valid coordinate range |
| `voltageNE` | `<Input type="number" />` | `<TextInput keyboardType="numeric" />` | Strict Non-Invention (blank if unmeasured) |
| `consumerNumber` | `<Input maxLength={12} />` | `<TextInput maxLength={12} />` | 12-digit numeric TANGEDCO ID |
| `serviceDetailsPdf` | HTML5 Drag & Drop File Box | `expo-document-picker` Modal | Max 25 MB, PDF format only |
| `signatureUrl` | N/A (Desktop) | `react-native-signature-canvas` | Base64 / PNG Blob to Cloud Storage |
