# Videep Mobile Ecosystem: Verified Findings & Missing Information Checklist

**Document Reference**: `software/mobile-app/docs/missing-information-checklist.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, Project Stakeholders, Admin Team  
**Status**: Rigorous Audit against Source Code (`software/src/`) and Firestore  

---

## 1. Verified Architecture & Components (100% Confirmed)

The following modules, schemas, business formulas, and template assets have been directly inspected and verified against the production codebase:

| Category | Component / Module | Source File | Status |
| :--- | :--- | :--- | :---: |
| **P2 Sales Order Form** | Sales order schema & prerequisite validation | `src/types/crm.types.ts`, `crmService.ts` | **VERIFIED** |
| **Technician Transfer** | Mandatory P2 guard, transfer history, notifications | `src/services/crmService.ts` (lines 523–620) | **VERIFIED** |
| **P3 Survey Structure** | All 4 survey tabs: General, Electrical, Solar, Structural | `src/features/crm/components/SiteSurveyChecklistModal.tsx` | **VERIFIED** |
| **Safety Telemetry** | Neutral-Earth threshold ($V_{NE} < 3.0\,\text{V}$) | `SiteSurveyChecklistModal.tsx` (lines 152–156) | **VERIFIED** |
| **BOM Presets** | 10 official template presets with HSN codes & prices | `src/features/quotations/components/QuotationFormModal.tsx` | **VERIFIED** |
| **Math Invariants** | Raw total, discount, taxable base, GST, grand total | `src/lib/quotationCalculator.ts` | **VERIFIED** |
| **Solar Composite GST** | 13.8% split (70% goods @ 12% + 30% services @ 18%) | `quotationCalculator.ts`, `QuotationFormModal.tsx` | **VERIFIED** |
| **Subsidies** | PM Surya Ghar Central (₹78k) & TN State (₹22k) | `QuotationFormModal.tsx` (lines 312–318) | **VERIFIED** |
| **Stock Check** | Live availability formula ($\text{Physical} - \text{Reserved}$) | `QuotationFormModal.tsx` (lines 367–386) | **VERIFIED** |
| **5-Page Templates** | Base image files `page1.png` through `page5.jpg` | `src/assets/quotation-template/` | **VERIFIED** |
| **Dynamic PDF Canvas** | Exact coordinate overlays across Pages 1–5 | `src/services/quotationPdfService.ts` | **VERIFIED** |
| **PDF Binary Compiler** | Native PDF 1.4 compilation (`/Filter /DCTDecode`) | `quotationPdfService.ts` (lines 75–175) | **VERIFIED** |
| **Approval Lifecycle** | `DRAFT` $\rightarrow$ `PENDING_ADMIN_APPROVAL` $\rightarrow$ `APPROVED` | `quotationService.ts` (lines 614–650) | **VERIFIED** |
| **Idempotent SO** | Duplicate-protected conversion to Sales Order | `quotationService.ts` (lines 659–750) | **VERIFIED** |

---

## 2. Items Requiring User Confirmation & Marked `UNKNOWN`

In strict compliance with Phase 1 instructions, any requirement, credential, or edge case that cannot be verified from the codebase is documented below with an explicit `UNKNOWN` marker.

### Item 1: `TECHNICAL` Role Permissions on Firestore (`QUOTATION_CREATE`)
- **Verified Codebase Fact**:
  - In `src/types/auth.types.ts` lines 185–192, `DEFAULT_ROLE_PERMISSIONS.TECHNICAL` contains:
    `['CRM_VIEW', 'CRM_EDIT', 'CUSTOMER_VIEW', 'QUOTATION_VIEW', 'SALES_ORDER_VIEW', 'INVENTORY_VIEW']`.
  - In `firestore.rules` lines 151–158:
    ```javascript
    match /quotations/{quoteId} {
      allow create: if isAuthenticated() && incomingMatchesTenant() && hasPermission('QUOTATION_CREATE');
    }
    ```
- **Architectural Conflict**:
  - The project requirement specifies: *"The Technical Person must be able to prepare quotations and submit quotations for Admin approval entirely through the mobile app."*
  - If a user with role `TECHNICAL` attempts to write directly to `/quotations/{quoteId}`, Firestore will reject with `Missing or insufficient permissions` unless `QUOTATION_CREATE` is granted to `TECHNICAL` in Firestore.
- **Status**: **`UNKNOWN`** (Awaiting confirmation from user: Should `QUOTATION_CREATE` be added to the `TECHNICAL` role in Firestore, or does the mobile app submit a quotation request document?)
- **Recommended Action**: Grant `QUOTATION_CREATE` to the `TECHNICAL` role profile in Firestore so technical engineers can draft quotations in `PENDING_ADMIN_APPROVAL` status.

---

### Item 2: WhatsApp Dispatch Mechanism (Client URL Scheme vs Cloud API)
- **Verified Codebase Fact**:
  - The desktop application implements WhatsApp dispatch via direct client web/app link schemes:
    `https://api.whatsapp.com/send?phone=${phone}&text=${encodedMessage}`.
  - Quotation documents contain tracking fields: `whatsappSent`, `whatsappSentAt`, `whatsappSentTo`.
- **Status**: **`UNKNOWN`** (Is WhatsApp dispatch on mobile intended to be direct device-to-app sharing via `expo-sharing` / WhatsApp URI scheme, or is there an automated WhatsApp Business Cloud API key with pre-approved Meta message templates?)
- **Recommended Action**: Implement native device sharing using `expo-sharing` and WhatsApp URI scheme (`whatsapp://send?phone=...&text=...`). This requires zero third-party API subscription costs and works seamlessly with the technician's existing WhatsApp account.

---

### Item 3: Discom Electricity PDF Uploading on Mobile
- **Verified Codebase Fact**:
  - In the desktop application, Discom service PDFs are uploaded on desktop and parsed using a local PDF extraction routine (`lead.serviceDetailsPdf.extractedData`).
  - The Site Survey Form on desktop pre-loads these values as read-only metadata.
- **Status**: **`UNKNOWN`** (Will technicians on mobile ever need to upload raw Discom bills on-site via camera/document picker, or will all Discom extraction remain a desktop pre-qualification step before lead assignment?)
- **Recommended Action**: Keep Discom PDF ingestion on desktop; display extracted consumption meta as read-only chips in the mobile survey header. Provide an optional photo attachment field in P3 survey for meter box photos.

---

### Item 4: Offline Conflict Resolution Policy
- **Verified Codebase Fact**:
  - Both desktop and mobile support Firestore synchronization.
  - If a lead or quote is modified on desktop while a technician is completing a survey offline, a conflict could theoretically occur.
- **Status**: **`UNKNOWN`** (What is the preferred conflict resolution strategy if desktop and mobile edit the same lead simultaneously?)
- **Recommended Action**: Enforce **Domain-Level Partitioning**:
  - Desktop sales team exclusively manages P2 (`salesOrderForm`) and initial lead status.
  - Mobile technical engineer exclusively manages P3 (`siteSurveyChecklist`) and quotation BOM.
  - Since the two roles write to distinct nested sub-objects, Firestore object merges will succeed without overwriting sales data.

---

## 3. Actionable Checklist for Phase 2 Implementation Approval

| Item # | Priority | Description | Required User Action / Decision |
| :---: | :---: | :--- | :--- |
| **1** | **CRITICAL** | Confirm `QUOTATION_CREATE` permission for `TECHNICAL` role | Approve adding `QUOTATION_CREATE` to `TECHNICAL` role permissions |
| **2** | **HIGH** | Confirm WhatsApp Proposal Delivery Method | Approve using `expo-sharing` + WhatsApp URL scheme |
| **3** | **HIGH** | Copy Template Image Assets to `mobile-app/assets/` | Approve copying `page1.png` to `page5.jpg` into `mobile-app/assets/quotation-template/` |
| **4** | **MEDIUM** | Neutral-to-Earth Voltage ($V_{NE}$) Warning UI | Approve blocking quote submission if $V_{NE} \ge 3.0\,\text{V}$ without explicit bypass |
| **5** | **LOW** | Camera attachment for rooftop & earthing pit photos | Confirm whether photo capture is required for Phase 2 |

---

## 4. Phase 1 Sign-Off Statement

All 8 technical analysis reports have been compiled based strictly on the verified production source code of Videep Solar Systems. **Zero application code has been modified or implemented during Phase 1.** 

We await the user's review and formal approval before initiating Phase 2 mobile screen development in `software/mobile-app/`.
