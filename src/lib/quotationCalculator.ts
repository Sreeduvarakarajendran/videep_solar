import type { QuotationLineItem } from '../types/billing.types';

export interface CalculationInputItem {
  id?: string;
  productId?: string;
  productName: string;
  description?: string;
  hsnSacCode?: string;
  quantity: number;
  unitPrice: number;
  discount?: number; // Percentage (e.g. 5 for 5%)
  taxRate?: number; // Percentage (e.g. 13.8 or 18)
}

export interface QuotationCalculationResult {
  items: QuotationLineItem[];
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  totalTax: number;
  grandTotal: number;
}

/**
 * Calculates item totals and quotation financial summary.
 * Exact formula:
 * Quantity × Unit Price = Raw Item total
 * Raw Item Total - Discount = Taxable amount
 * Taxable amount + Tax = Item Grand Total
 * 
 * Sum of Raw Item Totals = Subtotal
 * Subtotal - Total Discount = Taxable Amount
 * Taxable Amount + Total Tax = Grand Total
 */
export function calculateQuotation(itemsInput: CalculationInputItem[]): QuotationCalculationResult {
  let subtotal = 0;
  let totalDiscount = 0;
  let taxableAmount = 0;
  let totalTax = 0;

  const items: QuotationLineItem[] = itemsInput.map((input, idx) => {
    const qty = Math.max(0, Number(input.quantity) || 0);
    const unitPrice = Math.max(0, Number(input.unitPrice) || 0);
    const discountPercent = Math.max(0, Math.min(100, Number(input.discount) || 0));
    const taxRatePercent = Math.max(0, Number(input.taxRate) || 0);

    const rawAmount = Math.round(qty * unitPrice * 100) / 100;
    const discountAmount = Math.round((rawAmount * (discountPercent / 100)) * 100) / 100;
    const itemTaxable = Math.max(0, Math.round((rawAmount - discountAmount) * 100) / 100);
    const taxAmount = Math.round((itemTaxable * (taxRatePercent / 100)) * 100) / 100;
    const total = Math.round((itemTaxable + taxAmount) * 100) / 100;

    subtotal += rawAmount;
    totalDiscount += discountAmount;
    taxableAmount += itemTaxable;
    totalTax += taxAmount;

    return {
      id: input.id || `item_${Date.now()}_${idx}`,
      productId: input.productId,
      productName: input.productName || 'Solar Equipment',
      description: input.description || '',
      hsnSacCode: input.hsnSacCode || '8541',
      quantity: qty,
      unitPrice,
      discount: discountPercent,
      discountAmount,
      taxRate: taxRatePercent,
      taxableAmount: itemTaxable,
      taxAmount,
      total,
    };
  });

  subtotal = Math.round(subtotal * 100) / 100;
  totalDiscount = Math.round(totalDiscount * 100) / 100;
  taxableAmount = Math.round(taxableAmount * 100) / 100;
  totalTax = Math.round(totalTax * 100) / 100;
  const grandTotal = Math.round((taxableAmount + totalTax) * 100) / 100;

  return {
    items,
    subtotal,
    totalDiscount,
    taxableAmount,
    totalTax,
    grandTotal,
  };
}

/**
 * Backend verification function that enforces mathematical accuracy.
 * Validates that frontend totals match server-computed totals.
 */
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

  if (!isClose(verified.subtotal, claimedSubtotal)) {
    return { isValid: false, error: `Subtotal mismatch: claimed ${claimedSubtotal}, calculated ${verified.subtotal}` };
  }
  if (!isClose(verified.totalDiscount, claimedDiscount)) {
    return { isValid: false, error: `Discount mismatch: claimed ${claimedDiscount}, calculated ${verified.totalDiscount}` };
  }
  if (!isClose(verified.taxableAmount, claimedTaxable)) {
    return { isValid: false, error: `Taxable amount mismatch: claimed ${claimedTaxable}, calculated ${verified.taxableAmount}` };
  }
  if (!isClose(verified.totalTax, claimedTax)) {
    return { isValid: false, error: `Tax mismatch: claimed ${claimedTax}, calculated ${verified.totalTax}` };
  }
  if (!isClose(verified.grandTotal, claimedGrandTotal)) {
    return { isValid: false, error: `Grand total mismatch: claimed ${claimedGrandTotal}, calculated ${verified.grandTotal}` };
  }

  return { isValid: true };
}

/**
 * Calculates item totals for a single line item.
 */
export function calculateItemTotal(input: CalculationInputItem): QuotationLineItem {
  const res = calculateQuotation([input]);
  return res.items[0];
}
