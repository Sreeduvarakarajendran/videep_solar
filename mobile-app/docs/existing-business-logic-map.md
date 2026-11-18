# Videep Business Ecosystem — Phase 1: Existing Business Logic & Workflow Map

**Document Reference:** `DOC-VIDEEP-MOB-03`  
**System:** Videep Solar Systems Core Business Engine  
**Target Mobile App Location:** `software/mobile-app/`  
**Analysis Date:** November 2026  
**Source Baseline:** `src/services/` & `src/lib/`  

---

## 1. Dual-Team Pipeline & End-to-End Workflow

The Videep solar project execution lifecycle operates across two specialized operational teams:
- **Sales Team (Phase 1 & Phase 2)**: Prospect acquisition, requirement qualification, Electricity Bill PDF extraction, and Sales Order Form preparation.
- **Technical & Engineering Team (Phase 3 & Phase 4)**: Site physical roof inspection, electrical measurements, structural feasibility verification, and CPQ quotation issuance.

```mermaid
flowchart TD
    A["1. Lead Created<br/>(Walk-in, Digital Ads, Portal)"] --> B["2. Assigned to Sales Rep<br/>(Status: ASSIGNED)"]
    B --> C["3. Initial Contact & Call<br/>(Status: CONTACTED / FOLLOW_UP)"]
    C --> D["4. Electricity Bill PDF Upload<br/>(TANGEDCO Extraction)"]
    D --> E["5. Sales Order Form (Phase 2)<br/>(Autofill + Capacity Sizing)"]
    E --> F{"Sales Order Form<br/>COMPLETED & Saved?"}
    F -- No --> G["Transfer Locked<br/>(Validation Error Thrown)"]
    G --> E
    F -- Yes --> H["6. Transfer Lead to Technical<br/>(Status: QUALIFIED / P3 NOT_STARTED)"]
    H --> I["7. Field Site Survey (Phase 3)<br/>(Mobile GPS, Voltages, Roof, Photos)"]
    I --> J{"Site Survey<br/>COMPLETED?"}
    J -- No --> I
    J -- Yes --> K["8. isQuotationReady = true<br/>(Both P2 & P3 Completed)"]
    K --> L["9. Engineering BOM & Quotation<br/>(CPQ Solar Sizing & Pricing)"]
    L --> M["10. Customer Acceptance<br/>(Quotation -> Sales Order)"]
    M --> N["11. Inventory Stock Reservation<br/>(Available = Physical - Reserved)"]
    N --> O["12. Dispatch & GST Invoicing<br/>(70:30 Solar Composite Split)"]
```

---

## 2. Phase 2 (Sales Order Form) Lock & Transfer Logic

### 2.1 The Sales Order Form Lock Invariant
In [src/services/crmService.ts](file:///Users/suziesree/Documents/software/src/services/crmService.ts#L523-L567), the system enforces a strict programmatic lock preventing a Sales Representative from handing over a lead to the Technical Team until Phase 2 is completely verified:

```typescript
// INVARIANT RULE: Cannot assign to Technical unless Phase 2 is COMPLETED
if (lead.salesOrderFormStatus !== 'COMPLETED' && lead.salesOrderFormStatus !== 'SUBMITTED') {
  throw new Error(
    'Cannot transfer lead: Sales Order Form must be completely filled in and successfully saved before assigning this lead to the Technical Team.'
  );
}
```

### 2.2 Mandatory Fields Verification on Transfer
Before the transfer transaction executes, the backend verifies that four core business parameters are strictly populated and persisted:
1. `form.solarPlantCapacity` (e.g., "5 kWp") — Cannot be empty or whitespace.
2. `form.customerName` or `lead.contactPerson` — Must be valid string.
3. `form.customerContactNumber` or `lead.phone` — Valid 10-digit mobile.
4. `form.billingAddress` or `lead.address` — Physical installation address.

### 2.3 Transfer Audit & State Transition
Upon successful validation, `transferLeadToTechnical` performs an atomic write:
- Records an immutable `LeadTransferRecord` inside `lead.transferHistory` tracking:
  - `transferredBy` (Sales Rep UID)
  - `toTechnicalEngineerId` (Assigned Engineer UID)
  - `transferredAt` (ISO 8601 timestamp)
  - `reason` (Transfer remarks)
- Sets `lead.technicalEngineerId = engineerId`
- Sets `lead.siteSurveyFormStatus = 'NOT_STARTED'`
- Dispatches an in-app notification to the assigned Technical Engineer.

---

## 3. Phase 3 (Site Survey) & Strict Non-Invention Rule

### 3.1 On-Site Engineering Data Collection
The Site Survey checklist captures electrical, structural, and civil site conditions across 40+ attributes.

### 3.2 The Architectural Non-Invention Rule
> [!IMPORTANT]
> **Strict Non-Invention Standard**: Under no circumstances may the software default, invent, or guess unmeasured physical, electrical, or structural values. If a surveyor does not record a neutral-to-earth voltage, parapet height, or cable distance, the field **MUST remain null or empty**. Synthetic defaults will cause structural failures or electrical hazards.

### 3.3 Electrical Verification Invariants
- `voltageRN`, `voltageYN`, `voltageBN`: Phase-to-Neutral AC voltages (nominal: 230V ± 10%).
- `voltageNE`: Neutral-to-Earth voltage. Must be measured directly on site. In solar inverter synchronisation, $V_{NE} > 3\text{V}$ indicates poor earthing pit grounding and requires new earthing boreholes.
- `existingEbPhase`: Must match TANGEDCO meter ('1' single-phase or '3' three-phase). If proposed plant $> 3\text{kWp}$ on a single-phase connection, `ebPhaseEnhancement` must be flagged as `"Yes"`.

### 3.4 Quotation Readiness Evaluation
Quotation generation is programmatically blocked (`isQuotationReady = false`) until both phases are certified:
$$\text{isQuotationReady} = (\text{salesOrderFormStatus} \in [\text{COMPLETED}, \text{SUBMITTED}]) \land (\text{siteSurveyFormStatus} \in [\text{COMPLETED}, \text{SUBMITTED}])$$

---

## 4. Electricity Service Details PDF Extraction Engine

Implemented in [src/services/electricityPdfExtractionService.ts](file:///Users/suziesree/Documents/software/src/services/electricityPdfExtractionService.ts).

### 4.1 TANGEDCO Bi-Monthly Assessment Logic
In Tamil Nadu, TANGEDCO/TNEB bills domestic and small commercial consumers on a **bi-monthly** (every 2 months) assessment schedule. 
- The PDF parser reads up to 12 recent bi-monthly assessment records (covering 24 calendar months).
- **Consumption Averaging Algorithm**:
  $$\text{Total Units Consumed} = \sum_{i=1}^{n} \text{units}_i$$
  $$\text{Average Bi-Monthly Consumption} = \frac{\text{Total Units Consumed}}{n}$$
  $$\text{Equivalent Monthly Consumption} = \frac{\text{Average Bi-Monthly Consumption}}{2}$$
  $$\text{Average Daily Consumption} = \frac{\text{Equivalent Monthly Consumption}}{30}$$

### 4.2 Solar Sizing & Eligibility Rule
- **Sanctioned Load Rule**: Proposed Solar Plant Capacity ($\text{kWp}$) cannot exceed the DISCOM Sanctioned Load ($\text{kW}$). If a customer requests a 5 kWp system on a 3 kW sanctioned load, the system flags `loadEnhancement = 'Yes'`.
- **Default State**: If the electrical service document lacks unambiguous criteria, the system sets:
  - `solarEligibilityStatus = 'Pending Technical Verification'`
  - Detailed remarks requiring physical site verification.

### 4.3 Conflict Detection Engine
When a PDF is parsed, extracted values are compared against existing lead details to prevent accidental overwrites:
1. `consumerName` vs `lead.contactPerson`
2. `consumerNumber` vs `lead.discomDetails.discomConsumerNumber`
3. `serviceAddress` vs `lead.address`
4. `sanctionedLoad` vs existing load

If differences exist, the UI presents a **Conflict Resolution Dialog** allowing the user to inspect and select either the existing or extracted value.

---

## 5. Inventory Reservation & Stock Movement Invariants

Implemented in [src/services/inventoryService.ts](file:///Users/suziesree/Documents/software/src/services/inventoryService.ts).

### 5.1 Stock Invariant Equation
For any product at any warehouse location:
$$\text{Available Stock} = \text{Physical Stock} - \text{Reserved Stock}$$

> [!CAUTION]
> **Zero Deficit Invariant**: $\text{Available Stock} \ge 0$ at all times.
> If a reservation or dispatch would result in $\text{Available Stock} < 0$, the operation fails immediately with an atomic `ShortageError`.

### 5.2 Atomic Reservation Algorithm
1. Open a Firestore transaction (`runTransaction`).
2. Read Sales Order and target Location documents.
3. For each requested product in the BOM:
   - Read `products/{productId}` and `locationStock/{orgId}_{productId}_{locationId}`.
   - Calculate current $\text{Available} = \text{Physical} - \text{Reserved}$.
   - If $\text{Available} < \text{RequestedQty}$, accumulate deficit into `shortages` array.
4. If `shortages.length > 0`, **abort transaction** and throw `ShortageError`.
5. If all items have sufficient availability:
   - Increment `reservedStock` by `requestedQty` in `locationStock`.
   - Increment aggregate `totalReservedStock` in `products`.
   - Create a `stockReservations` record.
   - Create an append-only `stockMovements` ledger entry (`type: 'RESERVATION'`).
   - Commit transaction atomically.

### 5.3 Role-Based Stock Restriction
Sales representatives are prohibited from reserving warehouse stock. Stock reservation is strictly restricted to `INVENTORY`, `OPERATIONS`, and `ADMIN` roles.

---

## 6. Quotation CPQ & Sales Order Conversion

### 6.1 Quotation Financial Calculation Formula
Implemented in [src/lib/quotationCalculator.ts](file:///Users/suziesree/Documents/software/src/lib/quotationCalculator.ts):
$$\text{Raw Item Amount} = \text{Quantity} \times \text{UnitPrice}$$
$$\text{Item Discount Amount} = \text{Raw Item Amount} \times \left(\frac{\text{Discount}\%}{100}\right)$$
$$\text{Item Taxable Amount} = \text{Raw Item Amount} - \text{Item Discount Amount}$$
$$\text{Item Tax Amount} = \text{Item Taxable Amount} \times \left(\frac{\text{TaxRate}\%}{100}\right)$$
$$\text{Item Grand Total} = \text{Item Taxable Amount} + \text{Item Tax Amount}$$

$$\text{Subtotal} = \sum \text{Raw Item Amounts}$$
$$\text{Total Discount} = \sum \text{Item Discount Amounts}$$
$$\text{Taxable Amount} = \text{Subtotal} - \text{Total Discount}$$
$$\text{Total Tax} = \sum \text{Item Tax Amounts}$$
$$\text{Grand Total} = \text{Taxable Amount} + \text{Total Tax}$$

### 6.2 Duplicate Conversion Lock
When converting an accepted Quotation into a Sales Order:
- The system queries `salesOrders` where `quotationId == quote.id`.
- If an existing Sales Order is detected, the operation aborts with:
  `"A Sales Order (SO-XXXX) already exists for this quotation. Duplicate conversion prevented."`

---

## 7. Indian GST & Solar Composite Tax Split (70:30 Rule)

Under Indian Goods and Services Tax (GST) regulations for Solar Power Generating System (SPGS) EPC contracts:
- **Goods Component (70%)**: 70% of the gross contract value is treated as supply of solar modules, inverters, and equipment, taxed at **12% GST**.
- **Services Component (30%)**: 30% of the gross contract value is treated as supply of erection, testing, and commissioning services, taxed at **18% GST**.

### 7.1 Effective Composite Tax Rate
$$\text{Effective Rate} = (70\% \times 12\%) + (30\% \times 18\%) = 8.4\% + 5.4\% = \mathbf{13.8\%}$$

When `solarSplitTaxEnabled: true` in organization settings:
- **Intrastate Supply (within Tamil Nadu)**:
  - $\text{CGST} = \text{Taxable Amount} \times 6.9\%$
  - $\text{SGST} = \text{Taxable Amount} \times 6.9\%$
- **Interstate Supply**:
  - $\text{IGST} = \text{Taxable Amount} \times 13.8\%$

---

## 8. Payment Milestone Lifecycle

A solar EPC project follows three standard cashflow milestones:
1. **Advance Booking Milestone (20%)**: Required prior to equipment ordering and net-metering DISCOM paperwork submission.
2. **Dispatch & Delivery Milestone (70%)**: Due upon delivery of solar panels, inverter, and mounting structures to the customer site.
3. **Commissioning & Handover Milestone (10%)**: Payable upon grid synchronization, bi-directional net-meter installation, and testing sign-off.

### 8.1 Overpayment Prevention Rule
In [src/services/billingService.ts](file:///Users/suziesree/Documents/software/src/services/billingService.ts), recording a payment checks:
$$\text{Payment Amount} \le \text{Invoice Grand Total} - \text{Paid Amount}$$
If exceeded, the system throws an explicit `OverpaymentError`.

