# Videep Mobile Ecosystem: Quotation Calculation & CPQ Engine Analysis

**Document Reference**: `software/mobile-app/docs/quotation-engine-analysis.md`  
**Phase**: Phase 1 – Deep Architecture & Workflow Analysis  
**Audience**: Senior Software Architects, React Native Engineers, Finance Analysts, Solar Engineers  
**Status**: Verified against `src/lib/quotationCalculator.ts` & `QuotationFormModal.tsx`  

---

## 1. Overview & Architecture

The Quotation Engine (Configure, Price, Quote — CPQ) powers the commercial proposal generation for Videep Solar Systems. It translates site survey parameters (plant capacity, roof structure, phase) into a fully itemized Equipment Bill of Materials (BOM), validates mathematical invariants, applies India-specific statutory solar GST rates, computes Central (PM Surya Ghar) and State subsidies, checks warehouse stock availability, and outputs the exact figures rendered on the official 5-page PDF proposal.

---

## 2. The 10 Official Template BOM Presets

In `src/features/quotations/components/QuotationFormModal.tsx` (lines 35–140), Videep Solar defines **10 standard factory presets** representing a complete rooftop solar PV system. The mobile app must reproduce these exact 10 presets:

| # | Item Name (`productName`) | Technical Specification / Description | HSN/SAC | Default Qty | Unit | Default Unit Price (₹) | Default Tax Rate (%) |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **1** | **Solar PV Modules (Mono PERC / Bifacial)** | Topcon / DCR Mono Bifacial Solar PV Modules (540Wp - 580Wp) | `85414300` | 7 | Nos | ₹12,500 | 12% |
| **2** | **Solar Inverter (On-Grid 5kW)** | Deye / Luminous - 5 kW On-Grid Inverter (Deye / Luminous / as per availability) | `85044090` | 1 | Nos | ₹58,000 | 12% |
| **3** | **AC Distribution Box with SPD (ACDB)** | Havells / L&T - 5 kW AC Distribution Box with SPD | `85371000` | 1 | No | ₹7,500 | 18% |
| **4** | **DC Distribution Box (DCDB)** | Havells / L&T - DC Distribution Box with SPD | `85371000` | 1 | No | ₹8,200 | 18% |
| **5** | **Lightning Arrester** | Havells / L&T - 5 Spike Copper Bonded Lightning Arrester | `85354030` | 1 | No | ₹8,168 | 18% |
| **6** | **AC Cable and DC Cable (6 sqmm)** | Copper multi-strand UV protected 6 sqmm solar DC cables and AC grid cable | `85444990` | 1 | Lot | ₹9,500 | 18% |
| **7** | **Mounting Structure (GI Only)** | JSW / Tata Steel - GI Mounting Structure (for rooftop / as per site condition) | `73089090` | 1 | Set | ₹22,000 | 18% |
| **8** | **MC4 Connector (Stäubli)** | Original Stäubli MC4 Connectors with IP68 weatherproof sealing | `85366990` | 4 | Pair | ₹1,200 | 18% |
| **9** | **Solar Electrical Accessories** | Cable ties, conduits, lugs, glands, warning labels, and fasteners | `85389000` | 1 | Lot | ₹4,500 | 18% |
| **10**| **Earthing Rod and Chemical Compound** | Chemical earthing electrode rods with bentonite backfill compound | `85359090` | 3 | Nos | ₹4,200 | 18% |

---

## 3. Mathematical Formulas & Calculation Pipeline

The core calculation logic is encapsulated in `src/lib/quotationCalculator.ts`.

### A. Per-Line Item Formulas
For each line item $i$:
1. **Raw Item Total**:
   $$\text{rawAmount}_i = \text{round}_2(\text{quantity}_i \times \text{unitPrice}_i)$$
2. **Discount Amount**:
   $$\text{discountAmount}_i = \text{round}_2\left(\text{rawAmount}_i \times \frac{\text{discountPercent}_i}{100}\right)$$
3. **Item Taxable Base**:
   $$\text{itemTaxable}_i = \max(0, \text{round}_2(\text{rawAmount}_i - \text{discountAmount}_i))$$
4. **Tax Amount**:
   $$\text{taxAmount}_i = \text{round}_2\left(\text{itemTaxable}_i \times \frac{\text{taxRatePercent}_i}{100}\right)$$
5. **Item Grand Total**:
   $$\text{total}_i = \text{round}_2(\text{itemTaxable}_i + \text{taxAmount}_i)$$

*Note: All intermediate amounts are rounded to 2 decimal places using `Math.round(val * 100) / 100`.*

### B. Summary Level Formulas
$$\text{subtotal} = \text{round}_2\left(\sum_{i} \text{rawAmount}_i\right)$$
$$\text{totalDiscount} = \text{round}_2\left(\sum_{i} \text{discountAmount}_i\right)$$
$$\text{taxableAmount} = \text{round}_2\left(\sum_{i} \text{itemTaxable}_i\right)$$
$$\text{totalTax} = \text{round}_2\left(\sum_{i} \text{taxAmount}_i\right)$$
$$\text{grandTotal} = \text{round}_2(\text{taxableAmount} + \text{totalTax})$$

---

## 4. Indian Solar GST Mechanics: Composite 13.8% vs Itemized

### The Composite Solar EPC Tax Split (13.8%)
Under Indian GST Law (Notification No. 8/2021-Integrated Tax (Rate)), EPC turnkey contracts for solar power plants are treated as composite supplies with a mandatory deemed ratio:
- **70% Goods (Solar Equipment)**: Taxed @ 12% GST $\rightarrow 0.70 \times 12\% = 8.4\%$
- **30% Services (Erection & Commissioning)**: Taxed @ 18% GST $\rightarrow 0.30 \times 18\% = 5.4\%$
- **Effective Composite Tax Rate**:
  $$8.4\% + 5.4\% = 13.80\%$$

In `QuotationFormModal.tsx` and `quotationService.ts`:
- Turnkey quotations apply the **13.8% composite rate** across the contract subtotal.
- When itemized procurement is required, individual rates apply (12% for modules/inverters, 18% for BOS/distribution boxes/structures).
- Both modes are supported in the calculation engine without divergence.

---

## 5. PM Surya Ghar Muft Bijli Yojana & State Subsidy Architecture

Residential rooftop solar in India qualifies for direct Central Government capital subsidies under **PM Surya Ghar: Muft Bijli Yojana**, supplemented by State-specific assistance:

### Central National Subsidy Slabs
| Proposed Plant Capacity ($P$) | PM Surya Ghar Central Subsidy (₹) |
| :--- | :--- |
| **$P = 1\,\text{kWp}$** | ₹30,000 |
| **$P = 2\,\text{kWp}$** | ₹60,000 |
| **$P \ge 3\,\text{kWp}$** | **₹78,000 (Maximum Central Cap)** |

### Tamil Nadu State Subsidy
- Residential consumers in Tamil Nadu receive an additional state subsidy (typically **₹22,000** for $\ge 3\,\text{kWp}$ installations).
- **Total Combined Subsidy**:
  $$\text{totalSubsidy} = \text{nationalSubsidy} + \text{stateSubsidy} = ₹78,000 + ₹22,000 = ₹100,000$$

### Net Customer Cost Formula
$$\text{netCost} = \max(0, \text{grandTotal} - (\text{nationalSubsidy} + \text{stateSubsidy}))$$

*If the sales order form (P2) specifies an alternate subsidy amount, the engine parses the integer digits, caps national subsidy at ₹78,000, and assigns any surplus to state subsidy.*

---

## 6. Live Warehouse Stock Availability Validation

Before finalizing a proposal, the technical engineer can check warehouse stock to ensure equipment availability:

$$\text{availableStock} = \text{totalPhysicalStock} - \text{totalReservedStock}$$

### Matching Algorithm (from `QuotationFormModal.tsx` lines 367–386):
```typescript
const match = inventoryProducts.find(p => 
  (item.productId && p.id === item.productId) ||
  p.name.toLowerCase() === item.productName.toLowerCase() ||
  p.name.toLowerCase().includes(item.productName.toLowerCase()) ||
  item.productName.toLowerCase().includes(p.name.toLowerCase())
);

const available = match.totalAvailableStock ?? (match.totalPhysicalStock - match.totalReservedStock);
const isShortage = available < item.quantity;
```

- **Draft Quotes**: Shortages display an informative amber alert (`⚠️ Shortage: X units`) without blocking quote creation.
- **Accepted Quotes**: Upon customer acceptance and conversion to Sales Order, stock is formally moved into `stockReservations`.

---

## 7. Mathematical Invariant Verification Engine

In `src/lib/quotationCalculator.ts` lines 95–124, `validateQuotationCalculation` enforces server-side and client-side consistency:

```typescript
export function validateQuotationCalculation(
  items: QuotationLineItem[],
  claimedSubtotal: number,
  claimedDiscount: number,
  claimedTaxable: number,
  claimedTax: number,
  claimedGrandTotal: number
): { isValid: boolean; error?: string } {
  const verified = calculateQuotation(items);
  const isClose = (a: number, b: number) => Math.abs(a - b) <= 0.05;

  if (!isClose(verified.subtotal, claimedSubtotal)) return { isValid: false, error: 'Subtotal mismatch' };
  if (!isClose(verified.totalDiscount, claimedDiscount)) return { isValid: false, error: 'Discount mismatch' };
  if (!isClose(verified.taxableAmount, claimedTaxable)) return { isValid: false, error: 'Taxable mismatch' };
  if (!isClose(verified.totalTax, claimedTax)) return { isValid: false, error: 'Tax mismatch' };
  if (!isClose(verified.grandTotal, claimedGrandTotal)) return { isValid: false, error: 'Grand total mismatch' };

  return { isValid: true };
}
```

The mobile application **MUST** execute this verification function prior to saving or submitting any quotation to Firestore.
