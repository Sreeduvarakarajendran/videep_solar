# Videep Mobile Ecosystem: Five-Page Official Quotation PDF Analysis

**Document Reference**: `software/mobile-app/docs/five-page-pdf-analysis.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, Graphic / Document Engineers  
**Status**: Verified against `src/services/quotationPdfService.ts` & `QuotationPDFDocument.tsx`  

---

## 1. Overview & Template Architecture

The official Videep Solar Systems five-page quotation is a high-impact, brand-protected commercial proposal document. In the existing desktop application, it is rendered using high-resolution base image templates (`page1.png` through `page5.jpg` located in `src/assets/quotation-template/`) at **$1364 \times 2048$ pixels** ($2\times$ retina display scale), with dynamic text layered over specific coordinates and compiled directly into a PDF 1.4 binary.

```mermaid
flowchart LR
    A["Template Asset (page1.png - page5.jpg)"] --> B["High-Res Canvas (1364 x 2048 px)"]
    C["Quotation & CRM Data"] --> B
    B --> D["Dynamic Coordinate Text Overlays"]
    D --> E["Native PDF 1.4 Compiler (/Filter /DCTDecode)"]
    E --> F["Videep_Solar_Quotation_QT-XXXX.pdf"]
```

---

## 2. Page-by-Page Deep Technical Analysis

### PAGE 1: Cover, Customer Particulars & Financial Breakdown
- **Base Asset**: `src/assets/quotation-template/page1.png` ($1364 \times 2048$ px)
- **Visual Design**: Professional navy and emerald green solar corporate header, branded company badges, dual side-by-side data tables, and bottom company contact strip.

#### 1. Quotation Reference Badge (Top Right)
- **Position**: `right: W * 0.96`, `top: H * 0.022`, `height: 26px`
- **Background**: `rgba(255, 255, 255, 0.92)` with rounded corners (`radius: 6px`)
- **Rendered Content**:
  - Reference: `REF: ${quotation.quotationNumber}` (`bold 18px fontMono`, fill `#0f172a`)
  - If version $> 1$: `(v${version})` (`bold 18px fontSans`, fill `#d97706` amber)

#### 2. Customer Details Table (9 Dynamic Rows)
- **Table Coordinates**: `left: W * 0.445 + 20` (X: $\approx 627\,\text{px}$), `width: W * 0.51 - 24` ($\text{max width}: \approx 671\,\text{px}$)
- **Text Alignment**: Left-aligned, vertically centered at each row midline, with auto-truncation (`drawTruncatedText`):

| Row # | Target Metric / Field | Exact Canvas $Y_{\text{mid}}$ Coordinate | Font Specification | Fill Color |
| :---: | :--- | :--- | :--- | :---: |
| **1** | **Customer Name** (`customerName`) | $H \times (0.2578 + 0.0273 / 2) = 555.8\,\text{px}$ | `600 22px Google Sans` | `#0f172a` |
| **2** | **Mobile Number** (`customerPhone`) | $H \times (0.2861 + 0.0264 / 2) = 612.9\,\text{px}$ | `500 22px Google Sans` | `#0f172a` |
| **3** | **Email ID** (`customerEmail`) | $H \times (0.3135 + 0.0273 / 2) = 669.9\,\text{px}$ | `500 22px Google Sans` | `#0f172a` |
| **4** | **Town / District** (`town`) | $H \times (0.3418 + 0.0273 / 2) = 728.0\,\text{px}$ | `500 22px Google Sans` | `#0f172a` |
| **5** | **EB Consumer Number** (`consumerNumber`) | $H \times (0.3701 + 0.0273 / 2) = 786.0\,\text{px}$ | `600 22px Google Sans` | `#0f172a` |
| **6** | **Plant Size / Capacity** (`plantSize`) | $H \times (0.3984 + 0.0273 / 2) = 844.0\,\text{px}$ | `bold 22px Google Sans` | `#064e3b` (emerald) |
| **7** | **Structure Type** (`structureType`) | $H \times (0.4268 + 0.0273 / 2) = 902.1\,\text{px}$ | `500 22px Google Sans` | `#0f172a` |
| **8** | **Solar System Type** (`solarType`) | $H \times (0.4551 + 0.0283 / 2) = 961.0\,\text{px}$ | `500 22px Google Sans` | `#0f172a` |
| **9** | **Phase & Sanctioned Load** (`phase`) | $H \times (0.4844 + 0.0273 / 2) = 1019.0\,\text{px}$ | `500 22px Google Sans` | `#0f172a` |

#### 3. Cost Details Table (3 Rows)
- **Table Coordinates**: Currency symbol left align at `W * 0.565 + 20` ($790.6\,\text{px}$); Amount right align at `W * (0.565 + 0.395) - 20` ($1289.4\,\text{px}$):

| Row # | Field | Exact Canvas $Y_{\text{mid}}$ Coordinate | Left Symbol / Label | Right Amount Value | Font & Style |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **1** | **Subtotal** | $H \times (0.5654 + 0.0332 / 2) = 1192\,\text{px}$ | `₹` | `formatCurrencyINR(subtotal)` | `600 22px Google Sans`, fill `#0f172a` |
| **2** | **EB Charge** | $H \times (0.5996 + 0.0303 / 2) = 1259\,\text{px}$ | `₹` (if $> 0$) | `ebCharge > 0 ? format : 'Included'` | `500 22px Google Sans`, fill `#0f172a` |
| **3** | **Grand Total** | $H \times (0.6309 + 0.0371 / 2) = 1330\,\text{px}$ | `₹` | `formatCurrencyINR(grandTotal)` | `bold 26px Google Sans`, fill `#020617` |

#### 4. Subsidy & Net Cost Table (3 Rows)
- **Table Coordinates**: Shared horizontal bounds with Cost Table ($790.6\,\text{px}$ to $1289.4\,\text{px}$):

| Row # | Field | Exact Canvas $Y_{\text{mid}}$ Coordinate | Left Symbol | Right Amount Value | Font & Style |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **1** | **National Subsidy** | $H \times (0.7188 + 0.0332 / 2) = 1506\,\text{px}$ | `₹` | `formatCurrencyINR(nationalSubsidy)` | `600 22px Google Sans`, fill `#065f46` (emerald) |
| **2** | **State Subsidy** | $H \times (0.7529 + 0.0312 / 2) = 1574\,\text{px}$ | `₹` (if $> 0$) | `stateSubsidy > 0 ? format : '0.00'` | `600 22px Google Sans`, fill `#065f46` (emerald) |
| **3** | **Net Cost** | $H \times (0.7852 + 0.0430 / 2) = 1652\,\text{px}$ | `₹` | `formatCurrencyINR(netCost)` | **`900 30px Google Sans`**, fill `#020617` |

#### 5. Company Details Strip (Bottom Right)
- **Coordinates**: `X: W * 0.64 = 872.9 px`, `max width: W * 0.31 = 422.8 px`
- **Address**: $H \times (0.883 + 0.023 / 2) = 1832\,\text{px}$ (`600 18px fontSans`) $\rightarrow$ `"Videep Solar Systems, Coimbatore, Tamil Nadu"`
- **Phone**: $H \times (0.910 + 0.023 / 2) = 1887\,\text{px}$ (`bold 18px fontMono`) $\rightarrow$ `"+91 94422 12345"`
- **Email**: $H \times (0.937 + 0.023 / 2) = 1942\,\text{px}$ (`500 18px fontSans`) $\rightarrow$ `"info@videepsolar.com"`

---

### PAGE 2: Official Tier-1 Power & System Performance Warranty
- **Base Asset**: `src/assets/quotation-template/page2.jpg` ($1364 \times 2048$ px)
- **Content**: Static official warranty certificate.
- **Key Commercial Terms**:
  - 25-Year Linear Power Output Warranty on Tier-1 Solar PV Modules ($\ge 84.8\%$ output at year 25).
  - 10-Year or 5-Year Comprehensive Warranty on Solar Inverters.
  - 5-Year Workmanship & Structure Integrity Guarantee against wind loads up to 170 km/h.
  - Complete EPC Maintenance and O&M Support Protocol.

---

### PAGE 3: Proposal for Solar System — Equipment BOM Specification Table
- **Base Asset**: `src/assets/quotation-template/page3.jpg` ($1364 \times 2048$ px)
- **Content**: Detailed technical hardware schedule with dynamic capacity and quantity overlays:

```
+-----------------------------------------------------------------------------------+
|  EQUIPMENT BILL OF MATERIALS SPECIFICATIONS                  [ 4.3 kW HEADER ]   |
|  1. Solar PV Modules (DCR Mono Bifacial Topcon) ...........  [   7 Nos       ]    |
|  2. Solar Inverter (On-Grid Single/3 Phase) ...............  [   1 Nos       ]    |
|  3. AC Distribution Box with SPD (Havells / L&T) ............  Pre-printed        |
|  4. DC Distribution Box with SPD (Havells / L&T) ............  Pre-printed        |
|  5. Lightning Arrester (5 Spike Pure Copper) ..............  Pre-printed          |
|  6. Solar DC & AC Cables (6 sqmm Copper UV Protected) ......  Pre-printed         |
|  7. Mounting Structure (GI Pre-Galvanized 80 Micron) ......  [  4.3 kW       ]    |
|  8. Earthing Electrode Rods & Bentonite Compound ...........  Pre-printed         |
+-----------------------------------------------------------------------------------+
```

#### Dynamic Overlays on Page 3:
1. **Header Capacity Banner**:
   - `X: W * (0.515 + 0.15 / 2) = 804.7 px` (center), `Y: H * (0.108 + 0.032 / 2) = 253.9 px`
   - Font: `900 26px fontSans`, Fill: `#fde047` (bright amber yellow).
   - Value: `quotation.plantSize` (e.g. `"4.3 kW"` or `"5 kW"`).
2. **Column Quantities Overlay** (`Column X: W * (0.885 + 0.095 / 2) = 1271.9 px`, center-aligned, `bold 22px fontSans`, fill `#0f172a`):
   - **Row 1 (Solar Modules)**: $H \times (0.215 + 0.030 / 2) = 471.0\,\text{px} \rightarrow$ `"${modulesQty} Nos"` (e.g. `"7 Nos"`)
   - **Row 2 (Solar Inverter)**: $H \times (0.298 + 0.030 / 2) = 641.0\,\text{px} \rightarrow$ `"${inverterQty} Nos"` (e.g. `"1 Nos"`)
   - **Row 7 (Structure Capacity)**: $H \times (0.654 + 0.030 / 2) = 1370.0\,\text{px} \rightarrow$ `"${plantSize}"` (e.g. `"4.3 kW"`)

---

### PAGE 4: Payment Terms & 14 Commercial Conditions
- **Base Asset**: `src/assets/quotation-template/page4.jpg` ($1364 \times 2048$ px)
- **Commercial Milestones**:
  1. **20% Advance**: Payable upon signing proposal and initial site preparation.
  2. **70% Pre-Dispatch**: Payable prior to dispatch of modules, inverters, and BOS hardware from warehouse.
  3. **10% Post Net-Metering**: Payable upon successful installation, Discom bi-directional meter testing, and solar commissioning.
- **14 Commercial Terms**: Scope of customer civil works, net-metering approvals, Discom timelines, force majeure, warranty terms, and site safety.

---

### PAGE 5: Corporate Banking Details, UPI QR Code & Executive Authorization
- **Base Asset**: `src/assets/quotation-template/page5.jpg` ($1364 \times 2048$ px)
- **Content**:
  - Corporate Bank Account details (Account Name, Bank, Account #, IFSC Code, Branch).
  - Official Dynamic UPI QR Code for RTGS / NEFT / UPI payments.
  - Authorized Signatory seal and Executive Signature block.

---

## 3. PDF Compilation Algorithm (Standard PDF 1.4 Binary)

In `src/services/quotationPdfService.ts` lines 75–175:
- Instead of relying on heavy third-party PDF generators, Videep Solar implements an ultrafast native PDF 1.4 compiler:
  - Takes 5 high-resolution JPEG buffers rendered from canvas (`canvas.toDataURL('image/jpeg', 0.94)`).
  - Generates PDF Catalog (Object 1), Pages Tree (Object 2), Page Objects (Objects 3, 6, 9, 12, 15), Content Stream Objects (Objects 4, 7, 10, 13, 16), and XObject JPEG Image Streams (Objects 5, 8, 11, 14, 17) using native `/Filter /DCTDecode`.
  - Produces an ISO-standard PDF 1.4 document of under $1.5\,\text{MB}$ in under 400 milliseconds.

---

## 4. Mobile PDF Generation Architecture for Expo SDK 58

### Evaluation of Options for React Native:

| Strategy | Pros | Cons | Recommendation |
| :--- | :--- | :--- | :---: |
| **Option A: `expo-print` + HTML5 Canvas** | Exact coordinate parity with web, zero visual regression, uses identical code from `quotationPdfService.ts` | Requires WebView or hidden web context to run Canvas 2D context | **Recommended** |
| **Option B: `@react-pdf/renderer`** | Native React component tree | Does not support background image overlays with fractional pixel coordinates | Not Recommended |
| **Option C: Serverless Cloud Function** | Zero mobile device CPU overhead | Requires internet connectivity; fails when technician is offline in rural areas | Secondary Fallback |

### Recommended Mobile Implementation Blueprint:
1. Bundle base template assets (`page1.png` to `page5.jpg`) inside `software/mobile-app/assets/quotation-template/`.
2. Implement an offline HTML5 headless renderer utilizing `expo-print` or `react-native-webview` executing the exact canvas overlay script.
3. Export generated PDF directly to the device file system via `expo-file-system`.
4. Surface instant Preview (`quote-preview/[quoteId].tsx`) with options:
   - **View Full Proposal** (in-app PDF viewer).
   - **Share via WhatsApp** (`expo-sharing` or `Linking.openURL('whatsapp://send?...')`).
   - **Download to Device Storage**.
