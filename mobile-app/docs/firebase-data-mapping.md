# Videep Mobile Ecosystem: Firebase Firestore Data Architecture & Field Mapping

**Document Reference**: `software/mobile-app/docs/firebase-data-mapping.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, Firebase Security Architects  
**Status**: Verified against `firestore.rules`, `src/types/`, and live production database  

---

## 1. Overview & Multi-Tenant Model

The Videep Solar software ecosystem is built on a shared multi-tenant Firebase Firestore architecture. 

### Multi-Tenant Boundary:
- Primary Tenant ID: `org_videep_solar_main`
- Security Rules: Enforce `resource.data.organizationId == getUserOrgId()` and `incomingMatchesTenant()` across all queries and documents.
- Any mobile query lacking an `organizationId` filter will be rejected by Firestore with `FirebaseError: Missing or insufficient permissions`.

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : "employs"
    ORGANIZATIONS ||--o{ LEADS : "manages"
    ORGANIZATIONS ||--o{ QUOTATIONS : "issues"
    ORGANIZATIONS ||--o{ PRODUCTS : "stocks"
    USERS ||--o{ LEADS : "assigned to"
    LEADS ||--o{ QUOTATIONS : "originates"
    QUOTATIONS ||--o{ SALES_ORDERS : "converts to"
    SALES_ORDERS ||--o{ STOCK_RESERVATIONS : "reserves"
    ORGANIZATIONS ||--o{ NOTIFICATIONS : "dispatches"
```

---

## 2. Comprehensive Collection & Field Mapping Matrix

### 1. `leads` Collection
- **Document Path**: `/leads/{leadId}`
- **Permissions**: Read (`CRM_VIEW`), Create (`CRM_CREATE`), Update (`CRM_EDIT`)

| Existing Desktop Field | Data Type | Sub-Object | Mobile Screen | Status on Mobile | Desktop Synchronization Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Root | Assignments / Survey | Read-Only | Primary key across systems |
| `leadNumber` | `string` | Root | Lead Card / Header | Read-Only | Consistent reference |
| `organizationId` | `string` | Root | Store Context | Read-Only | Multi-tenant boundary match |
| `contactPerson` / `name` | `string` | Root | Assignments / Survey | Editable | Live updates customer profile |
| `phone` | `string` | Root | Assignments / Survey | Editable | Updates contact records |
| `email` | `string` | Root | Assignments / Survey | Editable | Updates contact records |
| `address` / `city` | `string` | Root | Assignments / Survey | Editable | Updates installation address |
| `status` | `LeadStatus` | Root | Lead Status Badge | Read-Only | Reflects CRM funnel status |
| `technicalEngineerId` | `string` | Root | Query Filter | System | Binds lead to mobile technician |
| `technicalEngineerName` | `string` | Root | Summary Pill | Read-Only | Assigned engineer label |
| `siteSurveyFormStatus` | `SiteSurveyFormStatus` | Root | Survey Status Badge | Editable | `NOT_STARTED` $\rightarrow$ `DRAFT` $\rightarrow$ `COMPLETED` |
| `isQuotationReady` | `boolean` | Root | Action Button Gate | Calculated | Triggers "Prepare Quote" button |
| `quotationId` | `string` | Root | Linked Quote Card | System | Sets active quotation reference |
| `quotationNumber` | `string` | Root | Linked Quote Card | System | Displays linked quote number |
| `salesOrderForm` | `SalesOrderFormData` | Nested Object | Survey Autofill | Read-Only | Source of P2 prefilled data |
| `salesOrderFormStatus` | `SalesOrderFormStatus`| Root | Eligibility Check | Read-Only | Must be `COMPLETED` to survey |
| `siteSurveyChecklist` | `SiteSurveyChecklistData`| Nested Object | P3 Survey Form | Editable | Full 4-tab technical survey |
| `transferHistory` | `LeadTransferRecord[]` | Nested Array | Lead Timeline | Append-Only | Audit log of technical transfers |
| `serviceDetailsPdf` | `Object` | Nested Object | Discom Strip | Read-Only | Electricity consumption meta |

---

### 2. `quotations` Collection
- **Document Path**: `/quotations/{quotationId}`
- **Permissions**: Read (`QUOTATION_VIEW`), Create (`QUOTATION_CREATE`), Update (`QUOTATION_EDIT` / `QUOTATION_APPROVE`), Delete (`false`)

| Existing Desktop Field | Data Type | Mobile Screen | Status on Mobile | Synchronization Result |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | CPQ / Preview | System Generated | Unique quotation identifier |
| `quotationNumber` | `string` | CPQ / Preview | System Generated | Serial format: `QT-YYYY-XXXX` |
| `organizationId` | `string` | Store Context | System | Multi-tenant tenant ID |
| `leadId` / `leadNumber` | `string` | Header Banner | Read-Only | Foreign key link to `leads` |
| `customerId` / `customerName` | `string` | Form / Cover Page | Editable | Dynamic customer header on PDF |
| `customerPhone` / `email` | `string` | Form / Cover Page | Editable | Customer contact details |
| `customerAddress` / `town` | `string` | Form / Cover Page | Editable | Installation location details |
| `consumerNumber` | `string` | Form / Cover Page | Editable | TNEB electricity consumer ID |
| `plantSize` | `string` | CPQ Capacity | Editable | Proposed capacity (e.g. `4.3 kW`) |
| `solarType` | `string` | CPQ Type | Editable | Default: `On-Grid Subsidy Solar Power Plant` |
| `structureType` | `string` | CPQ Structure | Editable | Default: `GI Mounting Structure` |
| `phase` | `string` | CPQ Electrical | Editable | Default: `3 Phase, 10 KW` |
| `items` | `QuotationLineItem[]` | CPQ BOM Table | Editable | 10 BOM items with HSN & unit prices |
| `subtotal` | `number` | Financial Summary | Calculated | Sum of line item raw amounts |
| `totalDiscount` | `number` | Financial Summary | Calculated | Sum of line item discount amounts |
| `taxableAmount` | `number` | Financial Summary | Calculated | `subtotal - totalDiscount` |
| `totalTax` | `number` | Financial Summary | Calculated | Sum of taxes (composite or itemized) |
| `grandTotal` | `number` | Financial Summary | Calculated | `taxableAmount + totalTax` |
| `nationalSubsidy` | `number` | Subsidy Section | Editable | PM Surya Ghar Central subsidy (₹78,000) |
| `stateSubsidy` | `number` | Subsidy Section | Editable | Tamil Nadu State subsidy (₹22,000) |
| `ebCharge` | `number` | Subsidy Section | Editable | Discom meter / processing charges |
| `netCost` | `number` | Subsidy Highlight | Calculated | `grandTotal - (national + state subsidy)` |
| `status` | `QuotationStatus` | Header / Approvals | Transitioned | `DRAFT` $\rightarrow$ `PENDING_ADMIN_APPROVAL` $\rightarrow$ `APPROVED` |
| `version` | `number` | Reference Badge | Incremented | Starts at 1; increments on revisions |
| `adminApprovalStatus` | `string` | Approvals Desk | Admin Only | `'PENDING' \| 'APPROVED' \| 'CHANGES_REQUESTED'` |
| `adminApprovedBy` / `At` | `string` | Approvals Desk | Admin Only | Approval audit stamp |
| `rejectionReason` | `string` | Rejection Alert | Admin / Tech | Feedback explaining revision request |
| `salesOrderId` | `string` | Status Banner | System | Set upon conversion to Sales Order |
| `whatsappSent` / `whatsappSentAt`| `boolean` / `string` | Share Action | Updated | Tracks proposal dispatch |

---

### 3. `products` Collection (Inventory & Stock)
- **Document Path**: `/products/{productId}`
- **Permissions**: Read (`INVENTORY_VIEW`), Create (`INVENTORY_CREATE`), Update (`INVENTORY_ADJUST`)

| Existing Desktop Field | Data Type | Mobile Usage | Status on Mobile |
| :--- | :--- | :--- | :--- |
| `id` | `string` | BOM Line Item Lookup | Read-Only |
| `name` | `string` | Item matching & auto-complete | Read-Only |
| `hsnCode` | `string` | Statutory tax identification | Read-Only |
| `category` | `string` | Equipment category filter | Read-Only |
| `totalPhysicalStock` | `number` | Stock availability calculation | Read-Only |
| `totalReservedStock` | `number` | Stock availability calculation | Read-Only |
| `totalAvailableStock` | `number` | $\text{Physical} - \text{Reserved}$ | Read-Only Alert Indicator |

---

### 4. `notifications` Collection
- **Document Path**: `/notifications/{notificationId}`
- **Permissions**: Read (`recipientUserId == uid || recipientUserId == 'ALL'`), Create (`incomingMatchesTenant()`)

| Field | Data Type | Mobile Usage |
| :--- | :--- | :--- |
| `id` | `string` | Notification ID |
| `organizationId` | `string` | Multi-tenant tenant ID |
| `recipientUserId` | `string` | Target user UID (Technician or Admin) |
| `type` | `NotificationType` | `'LEAD_ASSIGNED'`, `'QUOTATION_APPROVAL_REQUIRED'`, `'QUOTATION_APPROVED'`, `'QUOTATION_CHANGES_REQUESTED'` |
| `priority` | `string` | `'HIGH'`, `'URGENT'`, `'MEDIUM'` |
| `title` | `string` | Push & in-app banner title |
| `message` | `string` | Human-readable notification description |
| `recordId` | `string` | Linked `leadId` or `quotationId` (enables deep navigation) |
| `isRead` | `boolean` | Read status toggle |
| `createdAt` | `string` | ISO 8601 timestamp |

---

### 5. `documentSequences` Collection
- **Document Path**: `/documentSequences/{organizationId}_{prefix}_{year}`
- **Permissions**: Authenticated read and write (atomic transaction)

| Field | Data Type | Purpose |
| :--- | :--- | :--- |
| `organizationId` | `string` | Multi-tenant tenant ID |
| `prefix` | `'QT' \| 'SO'` | Document prefix |
| `year` | `number` | Current financial/calendar year (e.g. `2026`) |
| `currentSequence` | `number` | Monotonically increasing sequence integer (e.g. `109`) |
| `updatedAt` | `string` | Timestamp of last sequence increment |

---

## 3. Real-Time Synchronization & Offline Caching Architecture

```
[ Mobile UI (Expo) ]
       ↕
[ Zustand Stores (useSurveyStore, useQuotationStore) ]
       ↕
[ AsyncStorage Offline Cache ]  <--- Instant Local Read/Write
       ↕ (When Network Online)
[ Firebase Firestore SDK ]     <--- Realtime onSnapshot & Atomic Transactions
```

1. **Optimistic Updates**: When the technician edits survey fields or recalculates a BOM, changes immediately update Zustand and AsyncStorage.
2. **Network Reconnection**: Upon network availability, cached mutations are committed to Firestore via standard batch writes.
3. **Real-Time Subscriptions**: Tab screens listen via `onSnapshot` with `where('organizationId', '==', userOrgId)` so approvals and lead assignments reflect instantly without manual pull-to-refresh.
