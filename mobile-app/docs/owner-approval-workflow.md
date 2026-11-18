# Videep Mobile Ecosystem: Owner & Admin Quotation Approval Workflow

**Document Reference**: `software/mobile-app/docs/owner-approval-workflow.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, Business Operations, Admin Team  
**Status**: Verified against `quotationService.ts` lines 614–650 & `AdminQuotationApprovalsModal.tsx`  

---

## 1. Overview & Business Need

In commercial solar installations, accurate pricing, correct BOM specification, and valid subsidy deductions protect company margins and prevent customer disputes. The **Videep Solar Ecosystem** enforces a strict dual-custody governance model:

1. **Technical Engineers** configure the site-verified BOM, equipment ratings, and structural costs.
2. **Owners / Admins** retain exclusive authorization to approve financial margins, discounts, and dispatch of proposals to customers.

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Technical drafts quote
    DRAFT --> PENDING_ADMIN_APPROVAL : Submit for Approval
    
    state PENDING_ADMIN_APPROVAL {
        [*] --> InReview
        InReview --> MarginCheck
        InReview --> SubsidyCheck
        InReview --> StockVerification
    }
    
    PENDING_ADMIN_APPROVAL --> APPROVED : Admin Approves
    PENDING_ADMIN_APPROVAL --> CHANGES_REQUESTED : Admin Requests Revision
    PENDING_ADMIN_APPROVAL --> REJECTED : Admin Outright Rejects
    
    CHANGES_REQUESTED --> DRAFT : Tech modifies BOM (v2)
    
    APPROVED --> SENT : Shared via WhatsApp / PDF
    SENT --> ACCEPTED : Customer Accepts Proposal
    ACCEPTED --> SALES_ORDER_CREATED : Atomic Conversion (SO-YYYY-XXXX)
    
    REJECTED --> [*]
    SALES_ORDER_CREATED --> [*]
```

---

## 2. Technical Submission Protocol

When a Technical Engineer completes quotation configuration in `software/mobile-app/`:

### A. Pre-Submission Validation Checklist
1. **Customer Verification**: Legal customer name and 10-digit phone number must be populated.
2. **Line Item Quantity**: At least one line item with valid product name, quantity $> 0$, and unit price $> 0$.
3. **Mathematical Invariant**: `validateQuotationCalculation` passes with $\Delta \le \pm ₹0.05$.
4. **Site Survey Check**: P3 Site Survey must be in `'COMPLETED'` status on the parent lead.

### B. Submission Mutation (`quotationService.createQuotation` / `updateQuotation`)
- **Status Set**: `status = 'PENDING_ADMIN_APPROVAL'`
- **Admin Tracking Fields Initialized**:
  ```typescript
  adminApprovalStatus: 'PENDING',
  assignedSalespersonId: currentUser.uid,
  assignedSalespersonName: currentUser.name,
  version: quotation.version || 1,
  updatedAt: new Date().toISOString()
  ```
- **Notification Dispatched**:
  ```typescript
  await notificationService.createNotification({
    organizationId: quotation.organizationId,
    recipientUserId: 'ALL', // Broadcast to all Admins and Managers
    title: 'Quotation Pending Approval: ' + quotation.quotationNumber,
    message: `Quotation #${quotation.quotationNumber} for customer ${quotation.customerName} (₹${quotation.grandTotal.toLocaleString('en-IN')}) requires Admin review.`,
    type: 'QUOTATION_APPROVAL_REQUIRED',
    priority: 'HIGH',
    recordId: quotation.id,
    recordNumber: quotation.quotationNumber,
  });
  ```

---

## 3. Owner / Admin Approval Desk Specification

Admins review pending quotations on the desktop Admin Approvals Desk or the dedicated Mobile Admin Approvals Tab (`app/(admin)/(tabs)/approvals.tsx`).

### Information Displayed to Admin:
- **Lead Reference**: Customer Name, Installation Address, EB Consumer Number, Proposed Plant Size (e.g. `4.3 kW`).
- **Financial Breakdown**:
  - Subtotal: Raw equipment amount
  - Discount: Total commercial discount applied
  - Taxable Amount & Total Tax (13.8% composite solar GST split)
  - Grand Total: Final invoice price
  - PM Surya Ghar National Subsidy (₹78,000) & State Subsidy (₹22,000)
  - **Net Customer Investment**: `Grand Total - Subsidies`
- **Equipment BOM**: Expanded list of 10 line items with live warehouse stock status pill (`In Stock` / `Shortage`).
- **Survey Link**: One-tap shortcut to view the completed 4-tab Site Survey Form (P3).

---

## 4. Admin Decision Paths & State Transitions

### Decision 1: APPROVE
- **Pre-condition**: Admin role verified (`user.role === 'ADMIN' || user.role === 'MANAGER'`).
- **Action**: Admin taps **"Approve Proposal"**.
- **State Updates on `quotations/{quoteId}`**:
  ```typescript
  status: 'APPROVED',
  adminApprovalStatus: 'APPROVED',
  adminApprovedAt: new Date().toISOString(),
  adminApprovedBy: currentUser.uid,
  adminApprovalRemarks: remarks || 'Approved by Executive Admin'
  ```
- **Notification to Technical Engineer**:
  - `type: 'QUOTATION_APPROVED'`
  - `recipientUserId: quotation.assignedSalespersonId`
  - `title: 'Quotation Approved: ' + quotation.quotationNumber`
  - `message: 'Quotation #${quotation.quotationNumber} has been approved. You may now generate the 5-page PDF and send it to the customer.'`
- **Resulting Behavior**: Unlocks the **"Download 5-Page PDF"** and **"Share via WhatsApp"** buttons in the mobile app.

---

### Decision 2: REQUEST CHANGES / REJECT
- **Action**: Admin enters revision feedback into `adminReviewNotes` and taps **"Request Changes"** or **"Reject"**.
- **State Updates on `quotations/{quoteId}`**:
  ```typescript
  status: targetStatus === 'REJECTED' ? 'REJECTED' : 'CHANGES_REQUESTED',
  adminApprovalStatus: 'CHANGES_REQUESTED',
  rejectionReason: adminRemarks,
  adminReviewNotes: adminRemarks,
  adminReviewedAt: new Date().toISOString(),
  adminReviewedBy: currentUser.uid,
  adminReviewedByName: currentUser.name
  ```
- **Notification to Technical Engineer**:
  - `type: 'QUOTATION_CHANGES_REQUESTED'`
  - `recipientUserId: quotation.assignedSalespersonId`
  - `priority: 'HIGH'`
  - `title: 'Changes Requested on ' + quotation.quotationNumber`
  - `message: 'Admin feedback: ' + adminRemarks`
- **Resulting Behavior**:
  - Proposal remains locked against customer sharing.
  - In the technician's mobile view, an amber alert displays the Admin's remarks.
  - The technician edits the line items or discounts, which increments `version` (e.g. $v1 \rightarrow v2$), and resubmits for approval.

---

## 5. Security & Permission Enforcement Guard

In `firestore.rules` (lines 151–158):
```javascript
match /quotations/{quoteId} {
  allow read: if isAuthenticated() && isTenantResource(resource) && hasPermission('QUOTATION_VIEW');
  allow create: if isAuthenticated() && incomingMatchesTenant() && hasPermission('QUOTATION_CREATE');
  allow update: if isAuthenticated() && isTenantResource(resource) && incomingMatchesTenant() && (
    hasPermission('QUOTATION_EDIT') || hasPermission('QUOTATION_APPROVE')
  );
  allow delete: if false; // Immutable ledger
}
```

### RBAC Authorization Guard in `quotationService.ts`:
```typescript
if (newStatus === 'APPROVED' && user.role === 'SALES') {
  throw new Error('Unauthorized: Sales representatives cannot approve quotations. Quotation approval requires Admin or Manager authorization.');
}
```

The mobile application enforces this check at two layers:
1. **UI Layer**: The "Approve" button is only rendered if `profile.role === 'ADMIN' || profile.role === 'MANAGER'` or user has `QUOTATION_APPROVE` permission.
2. **Backend Layer**: Firestore rules and `quotationService` reject any non-admin approval attempt.

---

## 6. Audit Trail & Document History

Every approval transition is logged to `auditLogs/{logId}`:
- `action`: `'QUOTATION_APPROVE'` | `'QUOTATION_REJECT'` | `'QUOTATION_SUBMIT'`
- `userId`: Admin / Technician UID
- `userName`: User legal display name
- `details`: Snapshot of quotation total, margin, version, and remarks
- `timestamp`: ISO 8601 string
