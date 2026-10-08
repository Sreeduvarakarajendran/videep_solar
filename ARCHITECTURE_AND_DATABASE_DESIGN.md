# VIDEEP SOLAR SYSTEMS
## Enterprise CRM + Inventory + Billing Desktop Application
### Comprehensive Architecture & Database Design Specification (SaaS-Ready V1)

---

## 1. System Architecture

### 1.1 High-Level Architecture Diagram

```mermaid
graph TD
    subgraph ClientLayer ["Client Layer (Desktop - Windows 10/11)"]
        Win[Windows OS Host]
        subgraph ElectronRuntime ["Electron Runtime"]
            MainProc["Electron Main Process (Node.js/C++)<br/>• Auto-updater<br/>• Window & IPC Management<br/>• Local OS Printing / PDF Native Export<br/>• Hardware Serial/Barcode integration"]
            Preload["Preload Context Bridge<br/>• Context Isolation: Enabled<br/>• Sandbox: Enabled"]
            Renderer["Electron Renderer Process (Chromium)<br/>• React 18+ & TypeScript<br/>• Tailwind CSS + shadcn/ui<br/>• React Router v6 (SPA Navigation)<br/>• Zustand (Reactive Client State)<br/>• TanStack Query (Server State Cache)"]
        end
        Win --> MainProc
        MainProc <--> Preload
        Preload <--> Renderer
    end

    subgraph FirebaseClientSDK ["Firebase Client SDK (Modular v10+)"]
        AuthSDK["Firebase Auth SDK<br/>• Token Refresh & Session Persistence"]
        FirestoreSDK["Cloud Firestore SDK<br/>• Offline Cache (IndexedDB persistence)<br/>• Realtime Snapshot Listeners"]
        StorageSDK["Firebase Storage SDK<br/>• Direct Resumable Uploads"]
    end
    Renderer --> AuthSDK
    Renderer --> FirestoreSDK
    Renderer --> StorageSDK

    subgraph FirebaseBackend ["Google Cloud / Firebase Backend Platform"]
        FAuth["Firebase Authentication<br/>• Multi-Factor Auth (MFA)<br/>• Custom Claims: orgId, role, permissions"]
        CFirestore["Cloud Firestore (Multi-Tenant NoSQL)<br/>• Tenant Partitioning via organizationId<br/>• Document Collections & Atomic Transactions"]
        FStorage["Firebase Cloud Storage<br/>• Invoices, Quotations, Warranty Cards, KYC Files<br/>• Tenant Folder Isolation"]
        FSecRules["Firebase Security Rules Engine<br/>• RBAC & Tenant Isolation at Database Boundary"]
        
        subgraph CloudFunctionsLayer ["Firebase Cloud Functions (Node.js 20 LTS TypeScript)"]
            CF_Callable["HTTPS Callable Functions<br/>• Sequential Number Generator (Invoice/Quote)<br/>• User Invitation & Role Management<br/>• Payment Gateway Webhook Handlers"]
            CF_Triggers["Firestore Document Triggers<br/>• Stock Balance Denormalization<br/>• Audit Log Immutability Enforcement<br/>• Automated Follow-up Notifications"]
            CF_Scheduled["Cloud Scheduler (Cron)<br/>• Daily Overdue Invoices Flagging<br/>• Stock Low-Threshold Alerts<br/>• Daily CRM Follow-up Reminders"]
        end
    end

    AuthSDK <--> FAuth
    FirestoreSDK <--> CFirestore
    StorageSDK <--> FStorage
    CFirestore <--> FSecRules
    FStorage <--> FSecRules
    Renderer <--> CF_Callable
    CFirestore --> CF_Triggers
    CF_Scheduled --> CFirestore
```

### 1.2 Technology Decisions & Justifications

| Component | Selected Technology | Architectural Rationale |
|---|---|---|
| **Host Shell** | Electron (v30+) | Gives full access to Windows native features (silent thermal receipt/A4 printing, local file system export, offline caching, USB barcode/QR scanner integration) while maintaining 100% web codebase reusability for future SaaS web launch. |
| **Frontend Framework** | React 18+ & TypeScript | Strong type safety across inventory units, billing calculations, and Firestore documents. High performance with concurrent rendering. |
| **Styling & UI Kit** | Tailwind CSS + shadcn/ui | Radix UI accessible primitives with customized Tailwind styles; eliminates heavy runtime styling overhead and provides enterprise-grade, clean solar CRM interfaces. |
| **State Management** | Zustand + TanStack Query | Zustand handles local UI state (modals, active drawer, cart/order staging, offline status). TanStack Query handles server state caching, optimistic updates, and background refetching. |
| **Backend & Database** | Firebase Serverless (Firestore, Auth, Storage, Functions) | Zero server maintenance, instant multi-region scalability, built-in offline persistence on client (via IndexedDB in Electron Chromium), and push-based real-time stock/CRM synchronization. |
| **Custom Backend Need** | Cloud Functions (No Express) | Standard CRUD runs through client SDK via Firestore Security Rules. Complex, ACID-critical, or secret-dependent operations (sequential invoice numbering, role assignment, PDF generation) are implemented via Cloud Functions. |

---

## 2. Complete Module Architecture

The system is decomposed into 10 decoupled domain modules:

```mermaid
graph LR
    M1[1. Auth & IAM] --> M2[2. Organization & Settings]
    M2 --> M3[3. CRM & Lead Pipeline]
    M3 --> M4[4. Quoting & Engineering BOM]
    M4 --> M5[5. Sales Orders & Fulfillment]
    M5 --> M6[6. Inventory & Multi-Location Stock]
    M5 --> M7[7. Dispatch & Logistics]
    M5 --> M8[8. Invoicing & Receivables]
    M6 --> M7
    M8 --> M9[9. Audit & Compliance]
    M1 & M3 & M5 & M6 & M8 --> M10[10. Analytics & Reporting]
```

### Module Breakdown & Capabilities

1. **Authentication & Identity Access Management (IAM)**
   - Firebase Auth with Email/Password and MFA.
   - Organization tenant association via Firebase Auth Custom Claims (`orgId`, `role`, `permissions`).
   - Active session tracking and desktop machine authorization.

2. **Organization & Multi-Tenant Settings**
   - Company profile (Videep Solar branch info, GSTIN, PAN, Bank Details, Logo).
   - Global financial year configuration (e.g., `2024-2025`).
   - Document series numbering setup (`INV-`, `QT-`, `SO-`).
   - Notification and SMS/WhatsApp gateway configurations.

3. **CRM & Lead Pipeline**
   - Lead capture (Walk-in, Website, Referral, Government Subsidy Scheme).
   - Lead assignment engine (Round-robin or Manager-assigned).
   - Activity timeline (Calls, Site Visits, Roof Shadow Analysis, Feasibility checks).
   - Opportunity management with solar project sizes (e.g., 3kW On-Grid, 10kW Hybrid, 100kW Commercial).

4. **Solar Quotations & CPQ (Configure, Price, Quote)**
   - Pre-configured Solar Kits & Bill of Materials (BOM) templates (Panels, Inverters, Battery, Structure, BOS wires/switches).
   - Subsidy calculation (MNRE / Central & State government solar subsidies).
   - Quotation versioning (V1, V2, V3) with revision history and status tracking.

5. **Sales Orders & Booking**
   - Conversion of accepted Quotation into binding Sales Order.
   - Advance payment milestone capture (e.g., 20% advance, 70% before dispatch, 10% after commissioning).
   - Stock check and automated reservation creation.

6. **Inventory & Warehouse Management**
   - Multi-warehouse/site support (Central Warehouse, Regional Depots, Customer Installation Sites).
   - Physical Stock, Reserved Stock, Available Stock, In-Transit Stock, Damaged/RMA Stock.
   - Serial Number and Barcode tracking (Critical for solar panel flash test warranties and inverter serials).
   - Stock movement ledger and inter-location stock transfers.

7. **Dispatch & Delivery Operations**
   - Pick, Pack, and Dispatch slips.
   - Transporter details, vehicle numbers, E-way bill reference.
   - Partial shipment support with serial number scanning at dispatch.

8. **Billing, GST Invoicing & Accounts**
   - Tax Invoicing with Indian GST rules (CGST, SGST, IGST) and solar split taxation (70% Goods @ 12%, 30% Services @ 18% where applicable).
   - Payment receipts (Cheque, NEFT/RTGS, UPI, Cash) with partial payment & balance tracking.
   - Credit Notes and Debit Notes.

9. **Audit Trail & System Monitoring**
   - Append-only immutable log for all write/update/delete operations.
   - Snapshot diffs showing before and after states.
   - User IP, desktop client timestamp, and action tagging.

10. **Reports & Executive Dashboards**
    - CRM Conversion Funnels & Sales Rep Performance.
    - Inventory valuation (FIFO / Weighted Average) and dead-stock alerts.
    - Outstanding receivables aging report (30/60/90 days).
    - Solar installation capacity deployed (kWp / MWp).

---

## 3. Core Business Workflow & State Transition Architecture

```mermaid
stateDiagram-v2
    [*] --> Lead_New: Lead Ingested
    Lead_New --> Lead_Assigned: Assigned to Sales Rep
    Lead_Assigned --> Lead_Contacted: First Call / Meeting
    Lead_Contacted --> Lead_Qualified: Technical Feasibility Passed
    
    Lead_Contacted --> Lead_Lost: Unqualified / Budget / Drop
    Lead_Qualified --> Lead_Lost: Lost to Competitor
    Lead_Lost --> [*]: Deal Closed (Lost)

    Lead_Qualified --> Opportunity_Created: Converted (Deal Size, kWp defined)
    Opportunity_Created --> Quotation_Draft: Engineer prepares BOM & Price
    Quotation_Draft --> Quotation_Sent: Sent to Customer
    Quotation_Sent --> Quotation_Revised: Client requests change
    Quotation_Revised --> Quotation_Sent
    Quotation_Sent --> Quotation_Rejected: Client rejected
    Quotation_Rejected --> [*]: Opportunity Closed Lost

    Quotation_Sent --> Quotation_Accepted: Client Approved Quote
    Quotation_Accepted --> SalesOrder_Confirmed: Advance Payment Logged
    
    SalesOrder_Confirmed --> Stock_Check: Trigger Inventory Evaluation
    
    state Stock_Check {
        [*] --> CheckAvailability
        CheckAvailability --> Stock_Available: Physical - Reserved >= Required
        CheckAvailability --> Stock_Shortage: Physical - Reserved < Required
        Stock_Shortage --> Purchase_PO_Pending: Create Backorder / Requisition
        Purchase_PO_Pending --> Stock_Available: Material Received (GRN)
    }

    Stock_Available --> Stock_Reserved: Atomic Reservation Created
    Stock_Reserved --> Dispatch_Scheduled: Mobilization / Vehicle Assigned
    Dispatch_Scheduled --> Dispatched: Material Scanned (Serials Linked)
    
    Dispatched --> Stock_Deducted: Physical & Reserved Decremented
    Dispatched --> Invoice_Generated: Tax Invoice Issued
    
    Invoice_Generated --> Payment_Pending: Awaiting Due Amount
    Payment_Pending --> Payment_Partial: Milestone Received
    Payment_Partial --> Payment_Pending
    Payment_Pending --> Payment_Fully_Paid: Balance Zero
    
    Payment_Fully_Paid --> Installation_Commissioned: Net Metering / Subsidy Upload
    Installation_Commissioned --> Deal_Closed_Won: Final Audit & Warranty Issuance
    Deal_Closed_Won --> [*]
```

---

## 4. Multi-Tenant SaaS Architecture

### 4.1 Tenant Isolation Strategy

In Firestore, multi-tenancy is implemented through **Root Partitioning with Unified Schema and strict Security Rules**:
1. Every business collection contains an indexed `organizationId: string` field.
2. The user's JWT Custom Claims contain `orgId: string`, `role: string`, and `permissions: string[]`.
3. Firestore Security Rules enforce at the database engine level that:
   ```javascript
   request.auth != null && resource.data.organizationId == request.auth.token.orgId
   ```
4. Even if a compromised client executes a broad query, Firestore evaluates security rules as filters; the query strictly rejects if it does not constrain `where("organizationId", "==", auth.token.orgId)`.

```
Root Collections:
├── organizations/
│   └── {orgId}
│       ├── (metadata, licenses, settings, financialYears)
├── users/
│   └── {userId} (profile, linked orgId, status)
├── roles/
│   └── {roleId} (orgId, permissions, isSystemRole)
├── leads/
│   └── {leadId} (orgId, ...)
├── quotations/
│   └── {quotationId} (orgId, ...)
├── salesOrders/
│   └── {salesOrderId} (orgId, ...)
├── products/
│   └── {productId} (orgId, ...)
├── stock/
│   └── {stockId} (orgId, productId, locationId, ...)
├── invoices/
│   └── {invoiceId} (orgId, ...)
└── auditLogs/
    └── {auditLogId} (orgId, ...)
```

*Architectural Decision (Root Collection vs. Subcollections):*
Root-level collections with `organizationId` allow simple collection-group queries for global reporting, straightforward administrative migrations, flexible cross-entity transactions, and clean indexing without deep subcollection path coupling.

---

## 5. Complete Firestore Database Schema

### 5.1 Identity, Users & Roles

#### `organizations`
- **Document ID**: Auto-generated string (e.g., `org_videep_solar_01`)
- **Fields**:
  - `name`: string (Required) - e.g. "Videep Solar Systems Pvt Ltd"
  - `legalName`: string (Required)
  - `gstin`: string (Required) - Indian GST Number
  - `pan`: string (Required)
  - `email`: string (Required)
  - `phone`: string (Required)
  - `address`: map (Required)
    - `street`: string
    - `city`: string
    - `state`: string (State code, e.g. "GJ" / "24")
    - `pincode`: string
    - `country`: string ("IN")
  - `bankDetails`: array of maps
    - `bankName`: string
    - `accountNumber`: string
    - `ifscCode`: string
    - `branch`: string
  - `logoUrl`: string (Optional)
  - `subscription`: map (Required)
    - `plan`: string ("TRIAL" | "PRO" | "ENTERPRISE")
    - `status`: string ("ACTIVE" | "PAST_DUE" | "CANCELLED")
    - `maxUsers`: number
    - `validUntil`: timestamp
  - `settings`: map (Required)
    - `currency`: string ("INR")
    - `fiscalYearStart`: number (Month index, e.g. 4 for April)
    - `solarSplitTaxEnabled`: boolean (true for India solar composite 70/30 GST rules)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `users`
- **Document ID**: Firebase Auth UID (`string`)
- **Fields**:
  - `organizationId`: string (Required) - [Ref: organizations]
  - `email`: string (Required, unique within org)
  - `displayName`: string (Required)
  - `phoneNumber`: string (Optional)
  - `roleId`: string (Required) - [Ref: roles]
  - `status`: string (Required) - `ACTIVE` | `INVITED` | `SUSPENDED`
  - `allowedLocationIds`: array of strings - Warehouse/branch locations this user can access
  - `lastLoginAt`: timestamp (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `roles`
- **Document ID**: string (e.g. `role_admin`, `role_sales_exec`)
- **Fields**:
  - `organizationId`: string (Required)
  - `name`: string (Required) - "ADMIN", "SALES", "ACCOUNTS", "INVENTORY", "MANAGER", "TECHNICAL"
  - `description`: string (Optional)
  - `isSystemRole`: boolean (Required) - System roles cannot be deleted
  - `permissions`: array of strings (Required) - List of granular permission keys
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

---

### 5.2 CRM & Pipeline Collections

#### `leads`
- **Document ID**: Auto-generated string (e.g. `lead_893240`)
- **Fields**:
  - `organizationId`: string (Required)
  - `leadNumber`: string (Required) - Formatted: `LD-2024-00101`
  - `firstName`: string (Required)
  - `lastName`: string (Optional)
  - `companyName`: string (Optional)
  - `email`: string (Optional)
  - `phone`: string (Required)
  - `altPhone`: string (Optional)
  - `address`: map (Required)
    - `street`: string
    - `city`: string
    - `state`: string
    - `pincode`: string
  - `source`: string (Required) - `WEBSITE` | `REFERRAL` | `WALK_IN` | `EXHIBITION` | `GOVT_PORTAL` | `COLD_CALL`
  - `category`: string (Required) - `RESIDENTIAL` | `COMMERCIAL` | `INDUSTRIAL` | `AGRICULTURAL`
  - `systemRequirement`: map (Optional)
    - `sanctionedLoadKw`: number
    - `avgMonthlyUnits`: number
    - `proposedCapacityKw`: number
    - `roofType`: string ("RCC_FLAT" | "TIN_SHED" | "TILED")
    - `subsidyApplicable`: boolean
  - `assignedTo`: string (userId, Optional)
  - `status`: string (Required) - `NEW` | `ASSIGNED` | `CONTACTED` | `SITE_VISIT_SCHEDULED` | `QUALIFIED` | `WON` | `LOST`
  - `lostReason`: string (Optional) - `COMPETITOR_PRICE` | `BUDGET` | `FEASIBILITY_FAILED` | `DROPPED`
  - `opportunityId`: string (Optional) - Linked upon conversion
  - `customerId`: string (Optional) - Linked customer document
  - `lastContactedAt`: timestamp (Optional)
  - `nextFollowUpDate`: timestamp (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `followups`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `leadId`: string (Required) - [Ref: leads]
  - `assignedTo`: string (userId, Required)
  - `type`: string (Required) - `PHONE_CALL` | `SITE_VISIT` | `WHATSAPP` | `EMAIL` | `OFFICE_MEETING`
  - `status`: string (Required) - `SCHEDULED` | `COMPLETED` | `MISSED` | `CANCELLED`
  - `scheduledAt`: timestamp (Required)
  - `completedAt`: timestamp (Optional)
  - `notes`: string (Optional)
  - `outcome`: string (Optional)
  - `nextAction`: string (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `customers`
- **Document ID**: Auto-generated string (e.g. `cust_401923`)
- **Fields**:
  - `organizationId`: string (Required)
  - `customerNumber`: string (Required) - `CUST-0021`
  - `name`: string (Required)
  - `businessName`: string (Optional)
  - `type`: string (Required) - `INDIVIDUAL` | `ENTERPRISE` | `INSTITUTION`
  - `gstin`: string (Optional)
  - `pan`: string (Optional)
  - `phone`: string (Required)
  - `email`: string (Optional)
  - `billingAddress`: map (Required)
  - `installationSites`: array of maps
    - `siteId`: string
    - `siteName`: string
    - `address`: map
    - `contactPerson`: string
    - `contactPhone`: string
    - `discomConsumerNo`: string (Electricity Board Connection Number)
    - `sanctionedLoadKw`: number
  - `balancePayable`: number (Denormalized total outstanding across all invoices)
  - `status`: string ("ACTIVE" | "INACTIVE")
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `opportunities`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `opportunityNumber`: string (Required) - `OPP-2024-0042`
  - `leadId`: string (Required) - [Ref: leads]
  - `customerId`: string (Required) - [Ref: customers]
  - `title`: string (Required) - e.g. "15kW Commercial Rooftop - Apex Mills"
  - `capacityKw`: number (Required)
  - `systemType`: string (Required) - `ON_GRID` | `OFF_GRID` | `HYBRID` | `WATER_PUMP`
  - `stage`: string (Required) - `QUALIFIED` | `SURVEY_DONE` | `PROPOSAL_SENT` | `NEGOTIATION` | `WON` | `LOST`
  - `expectedValue`: number (Required)
  - `expectedClosingDate`: timestamp (Required)
  - `assignedTo`: string (userId, Required)
  - `activeQuotationId`: string (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

---

### 5.3 Quotations, Sales Orders & Engineering BOM

#### `quotationTemplates`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `name`: string (Required) - e.g. "Standard 5kW On-Grid Mono PERC Kit"
  - `capacityKw`: number (Required)
  - `items`: array of maps (Pre-configured BOM items)
    - `productId`: string
    - `productName`: string
    - `sku`: string
    - `defaultQuantity`: number
    - `unit`: string
  - `termsAndConditions`: string (Required)
  - `isActive`: boolean (Required)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `quotations`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `quotationNumber`: string (Required) - `QT-2425-00109` (Generated atomically)
  - `version`: number (Required) - 1, 2, 3...
  - `parentQuotationId`: string (Optional, if revised)
  - `opportunityId`: string (Required) - [Ref: opportunities]
  - `customerId`: string (Required) - [Ref: customers]
  - `customerSnapshot`: map (Required) - Frozen name, GSTIN, phone, address at quote time
  - `capacityKw`: number (Required)
  - `systemType`: string (Required)
  - `validUntil`: timestamp (Required)
  - `items`: array of maps (Required) - Embedded items for document atomicity
    - `itemId`: string (uuid)
    - `productId`: string
    - `productName`: string
    - `description`: string
    - `hsnSacCode`: string
    - `quantity`: number
    - `unit`: string ("NOS", "MTR", "SET")
    - `unitPrice`: number
    - `discountAmount`: number
    - `taxRatePercent`: number (e.g. 12 or 18)
    - `taxAmount`: number
    - `total`: number
  - `subtotal`: number (Required)
  - `totalDiscount`: number (Required)
  - `taxBreakup`: map (Required)
    - `cgst`: number
    - `sgst`: number
    - `igst`: number
  - `subsidyAmount`: number (Optional, government subsidy deduction)
  - `grandTotal`: number (Required)
  - `netPayableByCustomer`: number (Required, `grandTotal - subsidyAmount`)
  - `terms`: string (Required)
  - `status`: string (Required) - `DRAFT` | `PENDING_APPROVAL` | `SENT` | `ACCEPTED` | `REJECTED` | `SUPERSEDED`
  - `pdfStorageUrl`: string (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `salesOrders`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `salesOrderNumber`: string (Required) - `SO-2425-00088` (Atomic series)
  - `quotationId`: string (Required) - [Ref: quotations]
  - `customerId`: string (Required) - [Ref: customers]
  - `customerSnapshot`: map (Required)
  - `orderDate`: timestamp (Required)
  - `targetInstallationDate`: timestamp (Optional)
  - `capacityKw`: number (Required)
  - `items`: array of maps (Required)
    - `itemId`: string
    - `productId`: string
    - `productName`: string
    - `sku`: string
    - `orderedQty`: number
    - `dispatchedQty`: number (Tracks partial dispatch fulfillment)
    - `unitPrice`: number
    - `total`: number
  - `financialSummary`: map (Required)
    - `subtotal`: number
    - `taxAmount`: number
    - `grandTotal`: number
    - `advanceRequired`: number
    - `totalPaid`: number
    - `balanceDue`: number
  - `stockStatus`: string (Required) - `UNCHECKED` | `RESERVED` | `PARTIALLY_RESERVED` | `BACKORDERED` | `FULFILLED`
  - `status`: string (Required) - `CONFIRMED` | `IN_PROGRESS` | `PARTIALLY_DISPATCHED` | `COMPLETED` | `CANCELLED`
  - `commissioningStatus`: string - `NOT_STARTED` | `STRUCTURE_MOUNTED` | `WIRING_DONE` | `INSPECTION_PENDING` | `METERED`
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

---

### 5.4 Inventory & Warehouse Collections

#### `categories`
- **Document ID**: Auto-generated string (e.g. `cat_panels`)
- **Fields**:
  - `organizationId`: string (Required)
  - `name`: string (Required) - "Solar PV Modules", "Inverters", "Mounting Structures", "Solar Batteries", "BOS Wires & Cables"
  - `code`: string (Required)
  - `defaultHsnCode`: string (Required)
  - `defaultGstRate`: number (Required)
  - `isActive`: boolean (Required)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)

#### `locations` (Warehouses / Sites)
- **Document ID**: Auto-generated string (e.g. `loc_central_wh`)
- **Fields**:
  - `organizationId`: string (Required)
  - `name`: string (Required) - "Central Hub Warehouse", "Surat Branch Yard", "Site Mobile Store"
  - `code`: string (Required)
  - `type`: string (Required) - `WAREHOUSE` | `TRANSIT_VEHICLE` | `CUSTOMER_SITE` | `DEFECTIVE_BAY`
  - `address`: map (Required)
  - `isPrimary`: boolean (Required)
  - `isActive`: boolean (Required)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)

#### `products`
- **Document ID**: Auto-generated string (e.g. `prod_waaree_540w`)
- **Fields**:
  - `organizationId`: string (Required)
  - `sku`: string (Required, unique within org) - e.g. `SOL-PNL-WAA-540-BIFACIAL`
  - `name`: string (Required) - "Waaree 540W Mono PERC Bifacial Solar Panel"
  - `categoryId`: string (Required) - [Ref: categories]
  - `brand`: string (Required) - "Waaree", "Growatt", "Luminous", "Havells"
  - `model`: string (Optional)
  - `unit`: string (Required) - `NOS` | `MTR` | `KG` | `SET`
  - `hsnCode`: string (Required) - e.g. "85414011"
  - `gstRate`: number (Required) - 12 (for panels/inverters)
  - `purchasePrice`: number (Cost price)
  - `sellingPrice`: number (List price)
  - `minStockThreshold`: number (Low stock alert point)
  - `hasSerialNumbers`: boolean (Required - true for panels and inverters)
  - `warrantyMonths`: number
  - `specifications`: map (Optional)
    - `wattage`: number
    - `voltage`: number
    - `efficiency`: number
    - `phase`: string ("SINGLE_PHASE" | "THREE_PHASE")
  - `totalPhysicalStock`: number (Aggregated across all locations)
  - `totalReservedStock`: number (Aggregated across all locations)
  - `totalAvailableStock`: number (`totalPhysicalStock - totalReservedStock`)
  - `isActive`: boolean (Required)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `stock` (Per Product, Per Location Balance)
- **Document ID**: Natural composite hash: `{productId}_{locationId}`
- **Fields**:
  - `organizationId`: string (Required)
  - `productId`: string (Required) - [Ref: products]
  - `locationId`: string (Required) - [Ref: locations]
  - `physicalStock`: number (Required) - Total count on shelves
  - `reservedStock`: number (Required) - Count promised to Sales Orders
  - `availableStock`: number (Required) - Calculated: `physicalStock - reservedStock`
  - `damagedStock`: number (Required) - Defective/broken panels awaiting RMA
  - `inTransitStock`: number (Required) - En route between locations
  - `lastStockMovementAt`: timestamp
  - `updatedAt`: timestamp (Required)

#### `stockReservations`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `reservationNumber`: string (Required) - `RES-00912`
  - `salesOrderId`: string (Required) - [Ref: salesOrders]
  - `productId`: string (Required) - [Ref: products]
  - `locationId`: string (Required) - [Ref: locations]
  - `reservedQty`: number (Required)
  - `status`: string (Required) - `ACTIVE` | `RELEASED` | `CONSUMED`
  - `expiresAt`: timestamp (Optional - e.g. auto-release if order cancelled)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)

#### `stockMovements` (Append-Only Ledger)
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `movementNumber`: string (Required) - `MV-24-00451`
  - `productId`: string (Required) - [Ref: products]
  - `fromLocationId`: string (Optional, null on inward GRN)
  - `toLocationId`: string (Optional, null on dispatch reduction)
  - `quantity`: number (Required)
  - `movementType`: string (Required) - `PURCHASE_RECEIPT` | `SALES_DISPATCH` | `TRANSFER` | `DAMAGE_ADJUSTMENT` | `AUDIT_CORRECTION`
  - `referenceType`: string (Required) - `PURCHASE_ORDER` | `SALES_ORDER` | `DISPATCH` | `INTERNAL_TRANSFER` | `PHYSICAL_AUDIT`
  - `referenceId`: string (Required) - ID of the originating document
  - `serialNumbers`: array of strings (Optional - list of tracked panel/inverter serials moved)
  - `previousAvailableStock`: number
  - `newAvailableStock`: number
  - `notes`: string (Optional)
  - `createdAt`: timestamp (Required)
  - `createdBy`: string (userId, Required)

---

### 5.5 Dispatch, Billing & Accounts

#### `dispatches`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `dispatchNumber`: string (Required) - `DSP-2425-0012`
  - `salesOrderId`: string (Required) - [Ref: salesOrders]
  - `customerId`: string (Required) - [Ref: customers]
  - `sourceLocationId`: string (Required) - [Ref: locations]
  - `destinationSiteAddress`: map (Required)
  - `dispatchDate`: timestamp (Required)
  - `transporterName`: string (Optional)
  - `vehicleNumber`: string (Optional)
  - `lrEwayBillNumber`: string (Optional) - Indian E-Way Bill Number
  - `items`: array of maps (Required)
    - `productId`: string
    - `productName`: string
    - `quantity`: number
    - `scannedSerials`: array of strings - Barcode/serial numbers captured
  - `status`: string (Required) - `PREPARED` | `DISPATCHED` | `DELIVERED` | `CANCELLED`
  - `deliveredAt`: timestamp (Optional)
  - `recipientSignatureUrl`: string (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `invoices`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `invoiceNumber`: string (Required) - `INV-2425-00045` (Strict sequential legal invoice series)
  - `salesOrderId`: string (Required) - [Ref: salesOrders]
  - `dispatchId`: string (Optional) - [Ref: dispatches]
  - `customerId`: string (Required) - [Ref: customers]
  - `customerSnapshot`: map (Required) - Name, GSTIN, Billing Address, Place of Supply
  - `invoiceDate`: timestamp (Required)
  - `dueDate`: timestamp (Required)
  - `items`: array of maps (Required)
    - `itemId`: string
    - `productId`: string
    - `productName`: string
    - `hsnSacCode`: string
    - `quantity`: number
    - `unit`: string
    - `unitPrice`: number
    - `discountAmount`: number
    - `taxableAmount`: number
    - `gstRatePercent`: number
    - `cgstAmount`: number
    - `sgstAmount`: number
    - `igstAmount`: number
    - `total`: number
  - `subtotal`: number (Required)
  - `totalDiscount`: number (Required)
  - `taxableAmount`: number (Required)
  - `totalCgst`: number (Required)
  - `totalSgst`: number (Required)
  - `totalIgst`: number (Required)
  - `roundOff`: number (Required - fractional adjustments)
  - `grandTotal`: number (Required)
  - `paidAmount`: number (Required, denormalized sum of approved payments)
  - `outstandingAmount`: number (Required, `grandTotal - paidAmount`)
  - `status`: string (Required) - `DRAFT` | `ISSUED` | `PARTIALLY_PAID` | `PAID` | `CANCELLED` | `OVERDUE`
  - `pdfStorageUrl`: string (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `payments`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `receiptNumber`: string (Required) - `RCT-2425-00078`
  - `customerId`: string (Required) - [Ref: customers]
  - `invoiceId`: string (Optional, if against specific invoice) - [Ref: invoices]
  - `salesOrderId`: string (Optional, if advance deposit) - [Ref: salesOrders]
  - `amount`: number (Required)
  - `paymentDate`: timestamp (Required)
  - `paymentMode`: string (Required) - `CASH` | `NEFT_RTGS` | `UPI` | `CHEQUE` | `DEMAND_DRAFT`
  - `referenceNumber`: string (Optional) - UTR / Cheque / Transaction ID
  - `bankAccountId`: string (Optional) - [Ref: org bank account]
  - `clearingStatus`: string (Required) - `CLEARED` | `PENDING_CLEARANCE` | `BOUNCED` | `REVERSED`
  - `notes`: string (Optional)
  - `receiptPdfUrl`: string (Optional)
  - `createdAt`: timestamp (Required)
  - `updatedAt`: timestamp (Required)
  - `createdBy`: string (userId)
  - `updatedBy`: string (userId)

#### `creditNotes` & `debitNotes`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `noteNumber`: string (Required) - `CN-2425-0001` or `DN-2425-0001`
  - `originalInvoiceId`: string (Required) - [Ref: invoices]
  - `customerId`: string (Required) - [Ref: customers]
  - `amount`: number (Required)
  - `taxAdjusted`: map (CGST, SGST, IGST)
  - `reason`: string (Required) - `PRICE_REVISION` | `DEFECTIVE_RETURN` | `POST_COMMISSION_DISCOUNT`
  - `status`: string ("APPROVED" | "CANCELLED")
  - `createdAt`: timestamp (Required)
  - `createdBy`: string (userId)

---

### 5.6 Cross-Cutting Platform Collections

#### `auditLogs`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `userId`: string (Required)
  - `userName`: string (Required)
  - `userRole`: string (Required)
  - `module`: string (Required) - `AUTH` | `CRM` | `INVENTORY` | `BILLING` | `SETTINGS`
  - `action`: string (Required) - `CREATE` | `UPDATE` | `DELETE` | `STATUS_CHANGE` | `STOCK_ADJUST` | `EXPORT`
  - `targetCollection`: string (Required)
  - `targetDocumentId`: string (Required)
  - `previousValue`: map (Optional - null for CREATE)
  - `newValue`: map (Optional - null for DELETE)
  - `diff`: array of maps (Optional - keys changed)
  - `clientMetadata`: map (Required)
    - `ipAddress`: string
    - `appVersion`: string
    - `platform`: string ("windows")
  - `timestamp`: timestamp (Required, server-timestamp)

#### `notifications`
- **Document ID**: Auto-generated string
- **Fields**:
  - `organizationId`: string (Required)
  - `recipientUserId`: string (Required)
  - `title`: string (Required)
  - `body`: string (Required)
  - `type`: string (Required) - `FOLLOWUP_REMINDER` | `LOW_STOCK` | `QUOTE_ACCEPTED` | `PAYMENT_OVERDUE` | `ORDER_DISPATCHED`
  - `linkAction`: string (Route path in Electron, e.g. `/sales-orders/SO-2425-00088`)
  - `isRead`: boolean (Required, default false)
  - `createdAt`: timestamp (Required)

#### `documentSequences` (Atomic Counters)
- **Document ID**: Composite hash: `{organizationId}_{entityType}_{fiscalYear}`
- **Fields**:
  - `organizationId`: string (Required)
  - `entityType`: string (Required) - "INVOICE" | "QUOTATION" | "SALES_ORDER" | "DISPATCH" | "PAYMENT"
  - `fiscalYear`: string (Required) - "2024-2025"
  - `currentValue`: number (Required, integer counter)
  - `prefix`: string (e.g. "INV-2425-")
  - `updatedAt`: timestamp (Required)

---

## 6. Entity Relationship Diagram

```mermaid
erDiagram
    organizations ||--o{ users : employs
    organizations ||--o{ roles : defines
    organizations ||--o{ products : owns
    organizations ||--o{ locations : maintains
    organizations ||--o{ customers : serves
    
    customers ||--o{ leads : "originated from"
    customers ||--o{ opportunities : has
    customers ||--o{ quotations : receives
    customers ||--o{ salesOrders : places
    customers ||--o{ invoices : billed_to
    customers ||--o{ payments : remits

    leads ||--o{ followups : tracks
    leads ||--o| opportunities : converts_to

    opportunities ||--o{ quotations : generates
    quotations ||--o| salesOrders : confirms_to
    
    products ||--o{ stock : "stocked in"
    locations ||--o{ stock : stores
    products ||--o{ stockMovements : logs
    
    salesOrders ||--o{ stockReservations : holds
    stockReservations ||--|| stock : reduces_available
    
    salesOrders ||--o{ dispatches : fulfills_via
    dispatches ||--o{ stockMovements : deducts_physical
    
    salesOrders ||--o{ invoices : billed_as
    invoices ||--o{ payments : cleared_by
    invoices ||--o{ creditNotes : adjusted_by
```

---

## 7. Inventory Data Architecture & Concurrency Control

### 7.1 Stock Calculation & Invariants

```
Available Stock = Physical Stock - Reserved Stock
```

| Stock Metric | Meaning | Mutation Trigger |
|---|---|---|
| **Physical Stock** | Actual hardware physically present in the warehouse. | Increased on Purchase GRN; Decreased on Dispatch Outward. |
| **Reserved Stock** | Hardware promised to confirmed Sales Orders. | Increased on Sales Order confirmation; Decreased on Dispatch or Cancellation. |
| **Available Stock** | Free hardware that can safely be promised to new quotes/orders. | Mutates automatically with Physical or Reserved changes. |
| **Damaged Stock** | Defective/broken panels or inverters isolated for warranty replacement. | Moved from Physical Stock via Transfer/Damage action. |
| **In-Transit Stock** | Hardware in transport between Central Warehouse and Installation Site. | Deducted from Origin Physical, held in transit until Site GRN. |

### 7.2 Safe Concurrent Stock Updates (Firestore Transaction Model)

To prevent race conditions where two sales executives confirm orders simultaneously for the last remaining 10 solar panels:

```typescript
// Architectural Flow for Reserving Stock Safely
export async function reserveStockTransaction(
  db: Firestore,
  params: {
    organizationId: string;
    salesOrderId: string;
    locationId: string;
    items: Array<{ productId: string; quantity: number }>;
    userId: string;
  }
) {
  return await db.runTransaction(async (transaction) => {
    // 1. READ PHASE: Read all stock documents for items
    const stockRefs = params.items.map(item => 
      db.collection('stock').doc(`${item.productId}_${params.locationId}`)
    );
    const stockDocs = await Promise.all(stockRefs.map(ref => transaction.get(ref)));

    // 2. VALIDATION PHASE: Ensure enough available stock exists
    for (let i = 0; i < params.items.length; i++) {
      const item = params.items[i];
      const stockDoc = stockDocs[i];

      if (!stockDoc.exists) {
        throw new Error(`Item ${item.productId} does not exist at location ${params.locationId}`);
      }

      const currentData = stockDoc.data()!;
      const availableStock = currentData.physicalStock - currentData.reservedStock;

      if (availableStock < item.quantity) {
        throw new Error(
          `INSUFFICIENT_STOCK: Requested ${item.quantity} for product ${item.productId}, but only ${availableStock} is available.`
        );
      }
    }

    // 3. WRITE PHASE: Update reservedStock and create reservation logs atomically
    for (let i = 0; i < params.items.length; i++) {
      const item = params.items[i];
      const stockRef = stockRefs[i];
      const currentData = stockDocs[i].data()!;

      const newReservedStock = currentData.reservedStock + item.quantity;
      const newAvailableStock = currentData.physicalStock - newReservedStock;

      transaction.update(stockRef, {
        reservedStock: newReservedStock,
        availableStock: newAvailableStock,
        updatedAt: serverTimestamp()
      });

      // Write reservation log
      const resDocRef = db.collection('stockReservations').doc();
      transaction.set(resDocRef, {
        organizationId: params.organizationId,
        salesOrderId: params.salesOrderId,
        productId: item.productId,
        locationId: params.locationId,
        reservedQty: item.quantity,
        status: 'ACTIVE',
        createdAt: serverTimestamp(),
        createdBy: params.userId
      });
    }

    // Update Sales Order stock status
    const soRef = db.collection('salesOrders').doc(params.salesOrderId);
    transaction.update(soRef, {
      stockStatus: 'RESERVED',
      updatedAt: serverTimestamp(),
      updatedBy: params.userId
    });
  });
}
```

---

## 8. Billing & Financial Architecture

### 8.1 Financial Calculations & Rounding Rules

1. **Subtotal**: Sum of line items taxable amount before GST.
2. **Indian Solar GST Rule (Composite Supply Notification)**:
   - For complete EPC Solar Rooftop Systems: 
     - **70% of Project Value** is treated as Goods (Taxed at 12% GST: 6% CGST + 6% SGST, or 12% IGST).
     - **30% of Project Value** is treated as Services/Erection (Taxed at 18% GST: 9% CGST + 9% SGST, or 18% IGST).
   - The billing engine supports both **Standard Line-Item Tax** and **Solar Composite EPC Split Tax**.
3. **Rounding**: Strict adherence to Banker's Rounding / Half-to-Even on line items; Grand Total rounded off to nearest Indian Rupee (INR `roundOff: +0.24` or `-0.35`).
4. **Payment Reconciliation & Balance Invariant**:
   ```
   Outstanding Balance = Grand Total - Sum(Approved Payments) + Sum(Debit Notes) - Sum(Credit Notes)
   ```
   Whenever a Payment is confirmed cleared, a Cloud Function or transactional write updates the parent Invoice status:
   - `paidAmount == 0` -> `ISSUED`
   - `paidAmount > 0 && paidAmount < grandTotal` -> `PARTIALLY_PAID`
   - `paidAmount >= grandTotal` -> `PAID`

### 8.2 Atomic Sequential Document Numbering

In Firestore, document counts or client-side timestamps cannot guarantee legal sequential numbering without gaps. 
We use the **Dedicated Sequence Counter Pattern** wrapped inside Firestore Transactions (or a Cloud Function):

```typescript
// Atomic Sequence Generator: returns "INV-2425-00104"
export async function getNextSequenceNumber(
  db: Firestore, 
  orgId: string, 
  entityType: 'INVOICE' | 'QUOTATION' | 'SALES_ORDER',
  fiscalYear: string
): Promise<string> {
  const sequenceId = `${orgId}_${entityType}_${fiscalYear}`;
  const seqRef = db.collection('documentSequences').doc(sequenceId);

  return await db.runTransaction(async (t) => {
    const doc = await t.get(seqRef);
    let nextVal = 1;
    let prefix = '';

    if (!doc.exists) {
      prefix = entityType === 'INVOICE' ? `INV-${fiscalYear}-` : 
               entityType === 'QUOTATION' ? `QT-${fiscalYear}-` : `SO-${fiscalYear}-`;
      t.set(seqRef, {
        organizationId: orgId,
        entityType,
        fiscalYear,
        currentValue: 1,
        prefix,
        updatedAt: serverTimestamp()
      });
    } else {
      const data = doc.data()!;
      nextVal = data.currentValue + 1;
      prefix = data.prefix;
      t.update(seqRef, {
        currentValue: nextVal,
        updatedAt: serverTimestamp()
      });
    }

    // Pad to 5 digits, e.g. "INV-2425-00001"
    return `${prefix}${String(nextVal).padStart(5, '0')}`;
  });
}
```

---

## 9. Role-Based Access Control (RBAC) & Permission Model

### 9.1 Role Matrix

| Permission Key | Description | ADMIN | SALES | ACCOUNTS | INVENTORY | MANAGER | TECHNICAL |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **CRM_LEADS_VIEW** | View leads list & detail | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| **CRM_LEADS_MANAGE** | Create, assign & edit leads | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| **CRM_OPP_MANAGE** | Create/edit opportunities | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| **QUOTE_CREATE** | Prepare quotations | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| **QUOTE_APPROVE** | Approve custom discounts | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| **ORDER_CONFIRM** | Convert quote to Sales Order | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ |
| **INV_STOCK_VIEW** | View stock counts & balances | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **INV_STOCK_ADJUST**| Perform manual stock correction | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| **INV_TRANSFER** | Initiate inter-location transfer| ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| **DISPATCH_CREATE** | Create & scan dispatch slips | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| **BILLING_VIEW** | View invoices & payments | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ |
| **BILLING_CREATE** | Generate GST tax invoices | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ |
| **PAYMENT_RECORD** | Record payments & receipts | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ |
| **TECH_SITE_SURVEY**| Upload roof photos & BOM specs | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| **REPORTS_EXPORT** | Export financial & stock excel | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ |
| **SETTINGS_MANAGE** | Configure Org, Users, Tax rules | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **AUDIT_LOG_VIEW** | View immutable audit trail | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

### 9.2 Custom Claims Strategy

To avoid expensive repeated Firestore lookups during Security Rules evaluation, the user's Auth token is minted with Custom Claims by an Admin Cloud Function:

```json
{
  "orgId": "org_videep_solar_01",
  "role": "SALES",
  "permissions": [
    "CRM_LEADS_VIEW",
    "CRM_LEADS_MANAGE",
    "CRM_OPP_MANAGE",
    "QUOTE_CREATE",
    "ORDER_CONFIRM",
    "INV_STOCK_VIEW",
    "TECH_SITE_SURVEY"
  ]
}
```

*Note on 1000-byte token limit:* When permission lists grow large, `permissions` are encoded as bitwise flags or standard role names in the claim, with granular overrides read from a cached local document.

---

## 10. Audit Logging Architecture

### 10.1 Audit Invariants
1. **Append-Only & Immutable**: Audit logs can **NEVER** be edited or deleted by any user or administrator through client SDKs.
2. **Deterministic Attribution**: Every log entry records `userId`, `userName`, `userRole`, `ipAddress`, and server timestamp.
3. **Delta Capture**: Tracks what changed with before & after state snapshots.

```mermaid
graph TD
    UserAction["User Action in Desktop UI<br/>(e.g. Price Discounted / Stock Reduced)"]
    FirestoreWrite["Firestore Document Write (Batch / Transaction)"]
    AuditRecord["Write to 'auditLogs' Collection"]
    SecRuleBlock["Security Rules: delete: if false;<br/>update: if false;"]
    
    UserAction --> FirestoreWrite
    FirestoreWrite --> AuditRecord
    AuditRecord --> SecRuleBlock
```

---

## 11. Required Firestore Composite Indexes (`firestore.indexes.json`)

To ensure ultra-fast querying and comply with Firestore's compound indexing rules:

```json
{
  "indexes": [
    {
      "collectionGroup": "leads",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "leads",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "assignedTo", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "followups",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "assignedTo", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "scheduledAt", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "quotations",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "customerId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "quotations",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "validUntil", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "salesOrders",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "orderDate", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "stock",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "locationId", "order": "ASCENDING" },
        { "fieldPath": "availableStock", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "stockMovements",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "productId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "invoices",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "invoiceDate", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "invoices",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "customerId", "order": "ASCENDING" },
        { "fieldPath": "outstandingAmount", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "payments",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "customerId", "order": "ASCENDING" },
        { "fieldPath": "paymentDate", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "auditLogs",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "organizationId", "order": "ASCENDING" },
        { "fieldPath": "module", "order": "ASCENDING" },
        { "fieldPath": "timestamp", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

---

## 12. Recommended Project Folder Structure

A production-grade Electron + React + TypeScript + Firebase repository layout:

```
videep-solar-desktop/
├── .github/
│   └── workflows/
│       ├── build-windows.yml       # Electron-builder CI for Windows NSIS exe / portable
│       └── deploy-functions.yml    # Automated Firebase Cloud Functions CI/CD
├── electron/
│   ├── main/
│   │   ├── index.ts                # Main process entry point
│   │   ├── ipcHandlers.ts          # IPC for printing, hardware, window controls
│   │   ├── autoUpdater.ts          # Windows Squirrel / generic auto-updater
│   │   └── menu.ts                 # Native application menus
│   └── preload/
│       └── index.ts                # Safe contextBridge exposing IPC API
├── src/
│   ├── app/
│   │   ├── App.tsx                 # App shell with Theme & Providers
│   │   ├── routes.tsx              # React Router v6 tree with permission guards
│   │   └── index.css               # Global Tailwind CSS styles
│   ├── assets/                     # Logos, icons, branding
│   ├── components/                 # Reusable UI Components
│   │   ├── ui/                     # shadcn/ui primitives (button, dialog, table, input)
│   │   ├── layout/                 # Sidebar, Header, WindowTitlebar, Breadcrumbs
│   │   ├── feedback/               # StatusBadge, EmptyState, LoadingSkeleton
│   │   └── forms/                  # FormField, CurrencyInput, SearchableCombobox
│   ├── features/                   # Domain Modules (Clean Feature-Sliced Architecture)
│   │   ├── auth/                   # Login, ForgotPassword, SessionManager
│   │   ├── dashboard/              # Executive KPI widgets, sales charts
│   │   ├── crm/                    # LeadsTable, LeadDetail, FollowUpTimeline
│   │   ├── quotations/             # SolarCPQBuilder, BOMCalculator, QuotePDFPreview
│   │   ├── sales-orders/           # OrderDetail, FulfillmentProgress, MilestoneTracker
│   │   ├── inventory/              # StockTable, LocationPicker, BarcodeScannerModal
│   │   ├── dispatch/               # DispatchSlip, EwayBillInput, SerialScanStep
│   │   ├── billing/                # InvoiceList, TaxSummaryWidget, PaymentReceiptModal
│   │   ├── reports/                # GSTReports, StockValuation, AgingAnalysis
│   │   ├── audit/                  # AuditTrailTable, DiffViewer
│   │   └── settings/               # OrgProfile, UsersAndRoles, FinancialYearSetup
│   ├── hooks/                      # Custom hooks (useAuth, usePermission, useDebounce)
│   ├── lib/                        # Core Singletons & SDK setups
│   │   ├── firebase.ts             # Initialized Firebase Auth, Firestore, Storage
│   │   ├── errors.ts               # Custom application error classes
│   │   ├── formatters.ts           # Indian INR currency (₹), date, and kWp formatters
│   │   └── pdf/                    # Client-side PDF generation / thermal printing
│   ├── stores/                     # Zustand state stores
│   │   ├── useAuthStore.ts         # User token, active org, permissions
│   │   ├── useUIStore.ts           # Sidebar collapsed, dark mode, modals
│   │   └── useCartBOMStore.ts      # Active quotation kit builder working state
│   └── types/                      # Shared strict TypeScript Interfaces
│       ├── crm.types.ts
│       ├── inventory.types.ts
│       ├── billing.types.ts
│       ├── user.types.ts
│       └── audit.types.ts
├── functions/                      # Firebase Cloud Functions (Node.js 20 TS)
│   ├── src/
│   │   ├── index.ts                # Cloud functions exports
│   │   ├── auth/                   # Custom claims setter, invite user
│   │   ├── sequences/              # Atomic sequential invoice/quote number generator
│   │   ├── triggers/               # Stock balance recalculator, audit log validator
│   │   ├── billing/                # Invoice PDF generator (Puppeteer)
│   │   └── scheduled/              # Daily cron for overdue payments & low stock
│   ├── package.json
│   └── tsconfig.json
├── firestore.rules                 # Multi-Tenant & RBAC Firestore Security Rules
├── firestore.indexes.json          # Predefined composite indexes
├── storage.rules                   # Tenant-isolated Storage security rules
├── electron-builder.json           # Windows packaging config (.exe installer, icon)
├── tailwind.config.js              # Theme colors (Solar Yellow/Amber, Deep Navy, Sleek Slate)
├── tsconfig.json
├── package.json
└── vite.config.ts                  # Vite + Electron build configuration
```

---

## 13. Required Firebase Cloud Functions

| Function Name | Trigger Type | Purpose |
|---|---|---|
| `onUserCreatedSetCustomClaims` | Auth Trigger (`auth.user().onCreate`) | Looks up user in `users` collection and assigns `orgId`, `role`, and `permissions` to Auth token custom claims. |
| `generateDocumentSequenceNumber` | HTTPS Callable (`onCall`) | Atomically increments and returns the next gapless legal document number (e.g. `INV-2425-00109`). |
| `inviteOrgUser` | HTTPS Callable (`onCall`) | Admin callable to provision a new user, send credentials, and set org membership. |
| `generateInvoicePdf` | HTTPS Callable (`onCall`) | Generates a standard GST-compliant PDF invoice with Videep Solar branding, saves to Storage, and returns download URL. |
| `onPaymentClearedUpdateInvoice` | Firestore Trigger (`payments/{id}` onUpdate/onCreate) | Recalculates total paid amount on the parent invoice and transitions status (`ISSUED` -> `PARTIALLY_PAID` -> `PAID`). |
| `onDispatchConfirmedReduceStock` | Firestore Trigger (`dispatches/{id}` onUpdate) | Deducts physical & reserved stock in the inventory ledger when a dispatch is marked `DELIVERED` or `DISPATCHED`. |
| `scheduledDailyFollowUpReminder` | Cloud Scheduler (Daily 08:00 IST) | Checks overdue lead follow-ups and creates notification records for assigned sales representatives. |
| `scheduledLowStockAlert` | Cloud Scheduler (Daily 09:00 IST) | Identifies products where `availableStock < minStockThreshold` and alerts Inventory Managers. |
| `scheduledOverdueInvoiceFlag` | Cloud Scheduler (Daily 00:00 IST) | Marks unpaid invoices exceeding `dueDate` as `OVERDUE` and sends email/in-app alert. |

---

## 14. Firestore Security Rules Design (`firestore.rules`)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper functions for tenant isolation & RBAC
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function getUserOrgId() {
      return request.auth.token.orgId;
    }
    
    function hasPermission(permission) {
      return isAuthenticated() && (
        permission in request.auth.token.permissions || 
        request.auth.token.role == 'ADMIN'
      );
    }
    
    function isTenantResource(rsc) {
      return rsc.data.organizationId == getUserOrgId();
    }
    
    function incomingMatchesTenant() {
      return request.resource.data.organizationId == getUserOrgId();
    }

    // 1. Organizations: View own org only; Update restricted to ADMIN
    match /organizations/{orgId} {
      allow read: if isAuthenticated() && getUserOrgId() == orgId;
      allow update: if isAuthenticated() && getUserOrgId() == orgId && hasPermission('SETTINGS_MANAGE');
      allow create, delete: if false; // Provisioned via Cloud Functions only
    }

    // 2. Users: View teammates in same org
    match /users/{userId} {
      allow read: if isAuthenticated() && (request.auth.uid == userId || isTenantResource(resource));
      allow write: if isAuthenticated() && hasPermission('SETTINGS_MANAGE') && incomingMatchesTenant();
    }

    // 3. Leads: CRM permission check
    match /leads/{leadId} {
      allow read: if isAuthenticated() && isTenantResource(resource) && hasPermission('CRM_LEADS_VIEW');
      allow create: if isAuthenticated() && incomingMatchesTenant() && hasPermission('CRM_LEADS_MANAGE');
      allow update: if isAuthenticated() && isTenantResource(resource) && incomingMatchesTenant() && hasPermission('CRM_LEADS_MANAGE');
      allow delete: if isAuthenticated() && isTenantResource(resource) && hasPermission('SETTINGS_MANAGE');
    }

    // 4. Quotations & Sales Orders
    match /quotations/{quoteId} {
      allow read: if isAuthenticated() && isTenantResource(resource);
      allow create: if isAuthenticated() && incomingMatchesTenant() && hasPermission('QUOTE_CREATE');
      allow update: if isAuthenticated() && isTenantResource(resource) && incomingMatchesTenant() && hasPermission('QUOTE_CREATE');
      allow delete: if false; // Financial quotes must be archived, never deleted
    }

    match /salesOrders/{soId} {
      allow read: if isAuthenticated() && isTenantResource(resource);
      allow create, update: if isAuthenticated() && isTenantResource(resource) && incomingMatchesTenant() && hasPermission('ORDER_CONFIRM');
      allow delete: if false;
    }

    // 5. Stock & Inventory
    match /stock/{stockId} {
      allow read: if isAuthenticated() && isTenantResource(resource) && hasPermission('INV_STOCK_VIEW');
      allow create, update: if isAuthenticated() && isTenantResource(resource) && hasPermission('INV_STOCK_ADJUST');
      allow delete: if false;
    }

    match /stockMovements/{movementId} {
      allow read: if isAuthenticated() && isTenantResource(resource) && hasPermission('INV_STOCK_VIEW');
      allow create: if isAuthenticated() && incomingMatchesTenant() && (hasPermission('INV_STOCK_ADJUST') || hasPermission('DISPATCH_CREATE'));
      allow update, delete: if false; // Append-only ledger
    }

    // 6. Invoices & Payments
    match /invoices/{invId} {
      allow read: if isAuthenticated() && isTenantResource(resource) && hasPermission('BILLING_VIEW');
      allow create, update: if isAuthenticated() && incomingMatchesTenant() && hasPermission('BILLING_CREATE');
      allow delete: if false; // Tax invoices can never be deleted (issue credit note instead)
    }

    match /payments/{payId} {
      allow read: if isAuthenticated() && isTenantResource(resource) && hasPermission('BILLING_VIEW');
      allow create: if isAuthenticated() && incomingMatchesTenant() && hasPermission('PAYMENT_RECORD');
      allow update: if isAuthenticated() && isTenantResource(resource) && hasPermission('PAYMENT_RECORD');
      allow delete: if false;
    }

    // 7. Audit Logs: Append-only by clients, strictly non-updatable and non-deletable
    match /auditLogs/{logId} {
      allow read: if isAuthenticated() && isTenantResource(resource) && hasPermission('AUDIT_LOG_VIEW');
      allow create: if isAuthenticated() && incomingMatchesTenant();
      allow update, delete: if false;
    }
  }
}
```

---

## 15. Potential Architectural Gotchas, Edge Cases & Mitigation Strategies

### 1. Offline Mode in Desktop Electron vs. ACID Concurrency
- **Problem**: Electron users might lose Internet connectivity at remote solar installation sites. Firestore client SDK natively caches reads and queues writes in IndexedDB. However, **Firestore Transactions fail when offline**, and sequential invoice generation requires live server communication.
- **Mitigation Strategy**:
  - Distinguish between **Offline-Permitted Operations** (viewing customer records, filling draft site surveys, logging phone call notes) and **Network-Required Operations** (official Tax Invoice issuance, legal Sales Order stock commitment, sequential sequence generation).
  - Provide an explicit "Offline Mode" banner in Electron. Disable sequence number generation and stock commitment until a verified online connection is re-established.

### 2. Gapless Legal Invoice Sequences in NoSQL
- **Problem**: In India (and under international VAT/GST laws), tax invoices must be continuous and strictly sequential without missing numbers. If a transaction generates `INV-00105` and the desktop crashes before the invoice is finalized, a legal gap occurs.
- **Mitigation Strategy**:
  - Invoices remain in `DRAFT` status with a temporary draft ID (e.g. `DRAFT-9123`) until the user clicks **"Finalize & Issue Invoice"**.
  - The sequence number is only fetched from the atomic counter inside the exact transaction that sets status to `ISSUED`.

### 3. Solar Panel Barcode & Serial Tracking Complexity
- **Problem**: A 100kW solar installation involves over 180 panels. Writing 180 individual document records in Firestore for each panel serial number can create excessive document read/write billing costs.
- **Mitigation Strategy**:
  - Store serial numbers as arrays of strings inside the `dispatches` and `stockMovements` documents, accompanied by barcode range prefixes (e.g., `WAA-540-001` through `WAA-540-180`).
  - Use a dedicated subcollection `serializedAssets` only for major serialized items (Inverters and Solar Batteries) requiring distinct 5–10 year warranty claim histories.

### 4. Custom Claims 1000-Byte Size Limit in Firebase Auth
- **Problem**: If an organization defines 50+ granular permissions, putting all permission strings into the user's JWT custom claim will exceed Firebase's 1000-byte token payload cap.
- **Mitigation Strategy**:
  - Store only `orgId` and `role` (e.g., `"SALES"`, `"ADMIN"`) in the custom claim.
  - In Firestore Security Rules, either check role hierarchies directly or cache the role's permissions matrix in a single global document (`/roles/{roleId}`) that rules can query using `get(/databases/$(database)/documents/roles/$(request.auth.token.role))`.

### 5. Multi-Branch Physical Stock Discrepancies
- **Problem**: Technicians moving mounting rails or cables directly from a vehicle to an installation site often bypass formal dispatch entries.
- **Mitigation Strategy**:
  - Model every technician installation vehicle as a specific `location` type (`TRANSIT_VEHICLE`).
  - Implement a simple "Site Handover" sign-off screen in the desktop app where the customer signs on a touch screen / mouse pad before stock status changes from `RESERVED` to `DEDUCTED`.
