# Videep Mobile Ecosystem: Existing Technical Workflow Analysis

**Document Reference**: `software/mobile-app/docs/existing-technical-workflow.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, Firebase Architects, Solar Operations Team  
**Status**: Verified against Source Code (`software/src/`)  

---

## 1. Executive Summary & Objective

The objective of the **Videep Mobile Ecosystem** is to reproduce the end-to-end CRM Technical Module from the existing desktop application (`React + Vite + Electron + Firebase`) into a high-performance, offline-capable mobile application (`Expo SDK 58 + React Native`) inside `software/mobile-app/`.

The primary mobile user is the **Technical Person (Solar Site Engineer)**. The mobile workflow spans from receiving an assigned lead with a verified Sales Order Form (P2), conducting the 4-tab Site Feasibility Survey (P3) on-site, performing solar engineering capacity and inverter sizing, building the 10-preset Equipment Bill of Materials (BOM), calculating composite solar GST and subsidies, generating the official 5-page PDF proposal, and submitting it to the Owner / Admin for final commercial approval.

```mermaid
flowchart TD
    subgraph Sales Intake [Phase 1 & Phase 2]
        A["1. Lead Captured / Imported"] --> B["2. Discom PDF Extracted"]
        B --> C["3. Sales Order Form (P2) Completed"]
    end

    subgraph Technical Handoff [Handoff & Assignment]
        C --> D{"Validation Guard: P2 Completed?"}
        D -- No --> E["Block Assignment (Validation Error)"]
        D -- Yes --> F["4. Transfer Lead to Technical Engineer"]
        F --> G["Emit 'LEAD_ASSIGNED' Notification"]
    end

    subgraph Mobile Technical Execution [Phase 3 Site Survey & CPQ]
        G --> H["5. Technical Lead Appears on Mobile"]
        H --> I["6. P3 Site Survey Form (4 Tabs)"]
        I --> J["GPS Capture & Voltage Checks (V_NE < 3V)"]
        J --> K["7. Technical Verification & Capacity Sizing"]
        K --> L["8. CPQ Quotation Engine (10 BOM Presets)"]
        L --> M["9. Live Inventory Stock Availability Check"]
        M --> N["10. Composite GST (13.8%) & PM Surya Ghar Subsidy"]
    end

    subgraph Approval & Execution [Phase 4 Finalization]
        N --> O["11. Submit Quotation for Admin Approval"]
        O --> P{"Admin Decision"}
        P -- Changes Requested --> Q["Return to Technical with Notes"]
        Q --> L
        P -- Approved --> R["12. Generate Official 5-Page PDF"]
        R --> S["13. Customer WhatsApp Proposal Dispatch"]
        S --> T["14. Customer Acceptance -> Sales Order & Stock Reservation"]
    end
```

---

## 2. Step-by-Step Technical Workflow Lifecycle

### Step 1: Lead Intake & Discom Service Details PDF Ingestion
- **Desktop Source**: `src/features/crm/components/LeadTable.tsx`, `src/services/crmService.ts`
- **Data Model**: `Lead` (`src/types/crm.types.ts`)
- **Process**:
  1. Leads are either imported in bulk via Excel (`crmService.importLeadsFromExcel`) or entered manually by Sales Representatives.
  2. The TNEB / Discom electricity service PDF is uploaded and parsed (`lead.serviceDetailsPdf.extractedData`), extracting consumer number, sanctioned load, connected phase, tariff code, and 12-month historical consumption data.
  3. The initial lead status is set to `NEW` or `CONTACTED`.

### Step 2: Sales Order Form (P2) Completion by Sales Team
- **Desktop Source**: `src/features/crm/components/SalesOrderFormModal.tsx`
- **Data Model**: `lead.salesOrderForm` (`SalesOrderFormData`)
- **Mandatory Requirements for Completion**:
  - `customerName`: Full legal name of customer.
  - `customerContactNumber`: Valid 10-digit mobile number.
  - `billingAddress`: Rooftop physical installation site address.
  - `solarPlantCapacity`: Proposed PV capacity (e.g. `4.3 kW` or `5 kW`).
  - `tnebConsumerNumber`: 12-digit consumer electricity number.
  - `tnebConsumerName`: Name registered on electricity meter.
  - `tariffCode`: Tariff code (e.g., `LA1A / Domestic`).
  - `ebSanctionedLoadAndPhase`: Sanctioned capacity and phase (e.g. `3 Phase, 10 KW`).
  - `totalProjectCost` & `subsidy`: Preliminary commercial ballpark.
- When saved, `lead.salesOrderFormStatus` is set to `'COMPLETED'` or `'SUBMITTED'`.

### Step 3: Technician Assignment Workflow & Validation Guard
- **Desktop Source**: `src/services/crmService.ts` lines 523–620 (`transferLeadToTechnical`)
- **Backend Guard**:
  ```typescript
  // Line 537-541: Hard prerequisite enforcement
  if (lead.salesOrderFormStatus !== 'COMPLETED' && lead.salesOrderFormStatus !== 'SUBMITTED') {
    throw new Error('Cannot transfer lead: Sales Order Form must be completely filled in and successfully saved before assigning this lead to the Technical Team.');
  }
  ```
- **Execution Logic**:
  1. Sales Executive or Admin selects an active Technical Engineer (`engineerId`, `engineerName`) and provides a transfer reason.
  2. System records a `LeadTransferRecord`:
     - `id`: `tr_${Date.now()}`
     - `fromSalesExecutiveId`: `currentUser.uid`
     - `toTechnicalEngineerId`: `engineerId`
     - `transferredAt`: ISO 8601 timestamp
     - `status`: `'ACTIVE'`
  3. Updates Firestore document `leads/{leadId}`:
     - `technicalEngineerId = engineerId`
     - `technicalEngineerName = engineerName`
     - `assignedTechnicalId = engineerId`
     - `assignedTechnicalName = engineerName`
     - `technicalAssignedAt = now`
     - `siteSurveyFormStatus = lead.siteSurveyFormStatus || 'NOT_STARTED'`
     - `transferHistory = [...(lead.transferHistory || []), transferRecord]`
  4. Dispatches in-app notification to `notifications/{notifId}`:
     - `type: 'LEAD_ASSIGNED'`
     - `recipientUserId: engineerId`
     - `priority: 'HIGH'`
     - `title: 'New Site Survey Assigned'`
     - `message: Lead ${lead.leadNumber} (${customerName}) transferred for Site Survey (Phase 3).`

### Step 4: Technical Mobile Reception & Filtering
- **Mobile Target**: `software/mobile-app/app/(tabs)/assignments.tsx` / `leads.tsx`
- **Firestore Query**:
  ```typescript
  query(
    collection(db, 'leads'),
    where('organizationId', '==', userOrgId),
    where('technicalEngineerId', '==', currentUser.uid)
  )
  ```
- **Technician UX**:
  - The technician opens the mobile app and immediately views all assigned leads grouped by status:
    - `NOT_STARTED`: New assignment waiting for site visit.
    - `DRAFT` / `IN_PROGRESS`: Survey started but pending telemetry measurements.
    - `COMPLETED`: Survey completed; ready for CPQ quotation.
    - `QUOTATION_PREPARED`: Quotation pending Admin approval.

### Step 5: Site Survey Form (P3) On-Site Execution
- **Desktop Source**: `src/features/crm/components/SiteSurveyChecklistModal.tsx`
- **Data Model**: `lead.siteSurveyChecklist` (`SiteSurveyChecklistData`)
- **Execution Breakdown (4 Tabs)**:
  1. **Tab 1: General & EB Connection**:
     - Auto-populates customer name, mobile, address, consumer number, and tariff from P2 / Discom PDF.
     - Mobile captures hardware GPS coordinates (`latitude`, `longitude`) via `expo-location`.
     - Records EB connection details, name transfer, and load enhancement needs.
  2. **Tab 2: Electrical Information**:
     - Records live measured 3-phase voltages ($V_{RN}, V_{YN}, V_{BN}$).
     - **Critical Safety Guard**: Neutral-to-Earth Voltage ($V_{NE}$). If $V_{NE} \ge 3.0\,\text{V}$, system issues an earth-pit fault warning.
  3. **Tab 3: Solar Plant & Cable Distances**:
     - Records array-to-DCDB, DCDB-to-inverter, inverter-to-ACDB, and meter cable run lengths.
     - Verifies earth pit count (default: 3) and WiFi network signal strength at inverter location.
  4. **Tab 4: Structural & Rooftop**:
     - Measures shadow-free rooftop area (Length $\times$ Breadth = Total Sq Ft).
     - Inspects roof condition (e.g. RCC slab, sheet), parapet height, building height.
     - Confirms water pressure for solar panel cleaning and rooftop staircase access.

### Step 6: Survey Completion & Readiness Evaluation
- **Desktop Source**: `src/services/crmService.ts` lines 474–521 (`saveSiteSurveyChecklist`)
- **Validation**:
  - Saving as `DRAFT`: Allowed at any time. Updates local cache and Firestore.
  - Submitting as `COMPLETED`: Requires `proposedPlantCapacity` to be explicitly filled.
- **Readiness Check**:
  - Evaluates `isQuotationReady = true` when proposed plant capacity and roof parameters are verified.
  - Updates `leads/{id}`:
    ```typescript
    siteSurveyFormStatus: 'COMPLETED',
    siteSurveyStatus: 'COMPLETED',
    siteSurveyUpdatedAt: now,
    isQuotationReady: true,
    completedAt: now,
    completedBy: currentUser.uid
    ```

### Step 7: CPQ Quotation Preparation & 10 BOM Presets
- **Desktop Source**: `src/features/quotations/components/QuotationFormModal.tsx`
- **Data Model**: `Quotation` (`src/types/billing.types.ts`)
- **Auto-Population Pipeline**:
  - `customerName` $\leftarrow$ `soForm.customerName || lead.companyName || lead.contactPerson`
  - `customerPhone` $\leftarrow$ `soForm.customerContactNumber || lead.phone`
  - `customerEmail` $\leftarrow$ `survey.mailId || lead.email`
  - `customerAddress` $\leftarrow$ `survey.address || soForm.billingAddress || lead.address`
  - `town` $\leftarrow$ `lead.city || survey.location || survey.district`
  - `consumerNumber` $\leftarrow$ `survey.consumerNo || soForm.tnebConsumerNumber`
  - `plantSize` $\leftarrow$ `survey.proposedPlantCapacity || soForm.solarPlantCapacity`
  - `structureType` $\leftarrow$ `survey.structureMaterialType || soForm.structureRoofTop`
  - `phase` $\leftarrow$ `survey.existingEbPhase || soForm.ebSanctionedLoadAndPhase`
- **BOM Line Items Initialization**:
  - Loads the 10 official template presets (`TEMPLATE_10_BOM_PRESETS`) covering Solar Modules, Inverter, ACDB, DCDB, Lightning Arrester, Cables, Mounting Structure, MC4 Connectors, Accessories, and Earthing Rods.
  - Live stock check verifies `totalAvailableStock` against quantity. If stock is insufficient, displays visual warning without blocking quote drafting.

### Step 8: Live Calculation & Invariant Enforcement
- **Desktop Source**: `src/lib/quotationCalculator.ts`
- **Calculation Rules**:
  - Raw Item Total = $\text{Quantity} \times \text{UnitPrice}$
  - Discount Amount = $\text{Raw Item Total} \times (\text{Discount\%} / 100)$
  - Taxable Base = $\text{Raw Item Total} - \text{Discount Amount}$
  - Tax Amount = $\text{Taxable Base} \times (\text{TaxRate\%} / 100)$
  - Grand Total = $\sum \text{Taxable Base} + \sum \text{Tax Amount}$
- **Subsidy Integration**:
  - Central National Subsidy: ₹78,000 (for $\ge 3\,\text{kWp}$ systems under PM Surya Ghar).
  - State Subsidy: ₹22,000 (Tamil Nadu state subsidy).
  - Net Customer Investment: $\text{GrandTotal} - (\text{NationalSubsidy} + \text{StateSubsidy})$.
- **Invariant Validation**:
  - `validateQuotationCalculation` ensures front-end computed totals match server-computed totals within $\pm ₹0.05$.

### Step 9: Quotation Submission for Admin Approval
- **Desktop Source**: `src/services/quotationService.ts` lines 438–516 (`createQuotation`)
- **Atomic ID Generation**:
  - Generates serial document sequence: `QT-YYYY-XXXX` via transaction on `documentSequences/{orgId}_QT_{year}`.
- **Document Creation**:
  - Written to `quotations/{quoteId}` with:
    - `status = 'PENDING_ADMIN_APPROVAL'`
    - `version = 1`
    - `assignedSalespersonId = currentUser.uid`
    - `leadId = lead.id`
    - `leadNumber = lead.leadNumber`
- **Lead Linkage & Activity**:
  - Updates `leads/{id}`: `quotationId = quotation.id`, `quotationNumber = quotation.quotationNumber`.
  - Appends CRM activity: `QUOTATION_CREATED`.
  - Emits in-app notification:
    - `type: 'QUOTATION_APPROVAL_REQUIRED'`
    - `recipientUserId: 'ALL'` (or Owner / Admin UID)
    - `priority: 'HIGH'`
    - `title: 'Quotation Pending Approval: QT-YYYY-XXXX'`

### Step 10: Admin Review & Decision Desk
- **Desktop Source**: `src/features/quotations/components/AdminQuotationApprovalsModal.tsx`, `quotationService.updateQuotationStatus`
- **Admin Actions**:
  - **Option A: Approve**:
    - Updates `status: 'APPROVED'`
    - Updates `adminApprovalStatus: 'APPROVED'`
    - Sets `adminApprovedAt = now`, `adminApprovedBy = adminUser.uid`
    - Emits notification to technician: `type: 'QUOTATION_APPROVED'`.
    - Enables 5-page PDF export and WhatsApp sending.
  - **Option B: Request Changes / Reject**:
    - Updates `status: 'CHANGES_REQUESTED'` or `'REJECTED'`
    - Updates `rejectionReason: adminRemarks`
    - Emits notification to technician: `type: 'QUOTATION_CHANGES_REQUESTED'`.
    - Technician revises BOM in mobile app $\rightarrow$ increments `version: 2` $\rightarrow$ resubmits.

### Step 11: Official 5-Page PDF Generation & Dispatch
- **Desktop Source**: `src/services/quotationPdfService.ts`, `QuotationPDFDocument.tsx`
- **Rendering**:
  - Compiles 5 high-resolution canvas pages (1364 $\times$ 2048 px) onto official Videep Solar template assets (`page1.png` to `page5.jpg`).
  - Native binary PDF 1.4 compilation with `/Filter /DCTDecode`.
- **Delivery**:
  - Technician / Sales shares PDF directly to customer via WhatsApp or native Android/iOS share sheet.

### Step 12: Customer Acceptance $\rightarrow$ Sales Order Conversion & Stock Reservation
- **Desktop Source**: `src/services/quotationService.ts` lines 659–750 (`acceptQuotationAndCreateSalesOrder`)
- **Duplicate Protection**:
  - Atomic idempotency check prevents duplicate conversion.
- **Conversion Execution**:
  1. Creates `salesOrders/{soId}` with sequence `SO-YYYY-XXXX`.
  2. Updates `quotations/{quoteId}`: `status: 'ACCEPTED'`, `salesOrderId: soId`.
  3. Automatically reserves hardware stock in `stockReservations` collection, deducting available warehouse quantity.

---

## 3. Workflow Boundary Matrix

| Workflow Stage | Initiator | Platform | Validation Checkpoints | Resulting State |
| :--- | :--- | :--- | :--- | :--- |
| **P2 Sales Order Form** | Sales Rep | Desktop | Customer contact, address, capacity, consumer # | `salesOrderFormStatus: 'COMPLETED'` |
| **Technical Assignment** | Admin / Sales | Desktop | Sales Order Form must be COMPLETED | `technicalEngineerId`, `LEAD_ASSIGNED` |
| **Site Survey (P3)** | Technical Engineer | Mobile App | Proposed capacity, roof condition, GPS, $V_{NE} < 3\,\text{V}$ | `siteSurveyFormStatus: 'COMPLETED'`, `isQuotationReady: true` |
| **Quotation CPQ Draft** | Technical Engineer | Mobile App | 10 BOM presets, stock check, 13.8% GST split | `Quotation` object drafted |
| **Submit for Approval** | Technical Engineer | Mobile App | Mathematical check ($\pm 0.05$), customer verified | `status: 'PENDING_ADMIN_APPROVAL'` |
| **Admin Decision** | Owner / Admin | Desktop / Mobile | Margin check, subsidy compliance, commercial terms | `status: 'APPROVED'` or `'CHANGES_REQUESTED'` |
| **Proposal Dispatch** | Tech / Sales | Mobile App | Quotation must be in `APPROVED` status | PDF generated, WhatsApp sent |
| **Sales Order Conversion** | Sales / Admin | Desktop | Idempotency check, quote must be `APPROVED` | `SO-YYYY-XXXX`, stock reserved |

---

## 4. Key Takeaways & Mobile Requirements

1. **Non-Negotiable Workflow Chain**: The mobile app cannot bypass P2 completion. If an unassigned or incomplete lead is encountered, the app must indicate the missing prerequisite.
2. **Offline Resilience**: Site surveys are frequently conducted in areas with zero cellular reception. Survey drafts and GPS coordinates must persist locally in AsyncStorage until connection is restored.
3. **Mathematical Parity**: The mobile app must execute the exact formulas from `src/lib/quotationCalculator.ts` without floating-point deviations.
4. **Approval Security**: A quotation cannot be shared with a customer until an Admin has explicitly changed its status to `APPROVED`.
