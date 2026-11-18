import { quotationService, CalculationInputItem } from '../src/services/quotationService';
import { Lead } from '../src/types';

export async function testQuotationAndPdf(): Promise<{ name: string; passed: boolean; error?: string }> {
  try {
    const itemsInput: CalculationInputItem[] = [
      {
        productName: 'Waaree 540W Mono PERC Solar Panels',
        quantity: 10,
        unitPrice: 18000,
        discount: 5, // 5% discount
        taxRate: 13.8, // 13.8% Solar Composite Supply GST
      },
      {
        productName: 'Growatt 5kW 3-Phase Inverter',
        quantity: 1,
        unitPrice: 65000,
        discount: 0,
        taxRate: 13.8,
      },
      {
        productName: 'HDGI Elevated Structure',
        quantity: 1,
        unitPrice: 45000,
        discount: 0,
        taxRate: 13.8,
      },
    ];

    // 1. Calculate Quotation
    const result = quotationService.calculateQuotation(itemsInput, 5);

    // Verify Calculations:
    // Item 1: Raw = 10 * 18000 = 180,000. Disc = 5% of 180,000 = 9,000. Taxable = 171,000. Tax = 171000 * 0.138 = 23,598. Total = 194,598
    // Item 2: Raw = 65,000. Disc = 0. Taxable = 65,000. Tax = 65000 * 0.138 = 8,970. Total = 73,970
    // Item 3: Raw = 45,000. Disc = 0. Taxable = 45,000. Tax = 45000 * 0.138 = 6,210. Total = 51,210
    // Subtotal: 180,000 + 65,000 + 45,000 = 290,000
    // Total Discount: 9,000
    // Taxable Amount: 281,000
    // Total Tax: 23,598 + 8,970 + 6,210 = 38,778
    // Grand Total: 281,000 + 38,778 = 319,778
    // Subsidy (5kW >= 3kW): 78,000
    // Net Customer Investment: 319,778 - 78,000 = 241,778

    if (result.subtotal !== 290000) {
      throw new Error(`Expected subtotal 290000, got ${result.subtotal}`);
    }
    if (result.totalDiscount !== 9000) {
      throw new Error(`Expected discount 9000, got ${result.totalDiscount}`);
    }
    if (result.taxableAmount !== 281000) {
      throw new Error(`Expected taxable 281000, got ${result.taxableAmount}`);
    }
    if (result.totalTax !== 38778) {
      throw new Error(`Expected tax 38778, got ${result.totalTax}`);
    }
    if (result.grandTotal !== 319778) {
      throw new Error(`Expected grandTotal 319778, got ${result.grandTotal}`);
    }
    if (result.subsidyAmountEstimated !== 78000) {
      throw new Error(`Expected subsidy 78000, got ${result.subsidyAmountEstimated}`);
    }
    if (result.customerNetPayable !== 241778) {
      throw new Error(`Expected net payable 241778, got ${result.customerNetPayable}`);
    }

    // 2. Generate 5-Page Quotation PDF HTML
    const mockLead: Lead = {
      id: 'l_1',
      organizationId: 'org_videep',
      leadNumber: 'LD-2026-0001',
      contactPerson: 'R. Prabhakaran',
      phone: '9876543210',
      address: 'Emerald City, Coimbatore',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641035',
      source: 'Walk-in',
      requirement: '5 kWp On-Grid Solar',
      estimatedValue: 320000,
      status: 'QUALIFIED',
      temperature: 'HOT',
      priority: 'HIGH',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'admin',
    };

    const html = quotationService.generateFivePageQuotationHtml({
      quotationNumber: 'QT-2026-1001',
      customerName: 'R. Prabhakaran',
      subtotal: result.subtotal,
      totalDiscount: result.totalDiscount,
      taxableAmount: result.taxableAmount,
      totalTax: result.totalTax,
      grandTotal: result.grandTotal,
      subsidyAmountEstimated: result.subsidyAmountEstimated,
      customerNetPayable: result.customerNetPayable,
      items: result.items,
    }, mockLead);

    if (!html.includes('Page 1: COVER') && !html.includes('Page 2: Technical') && !html.includes('Page 3: Bill of Materials')) {
      throw new Error('Expected 5-page quotation HTML structure');
    }
    if (!html.includes('₹319,778') || !html.includes('₹78,000')) {
      throw new Error('Quotation figures missing in generated PDF HTML');
    }

    return { name: 'Quotation Engine, 13.8% Tax Split & 5-Page PDF', passed: true };
  } catch (err: any) {
    return { name: 'Quotation Engine, 13.8% Tax Split & 5-Page PDF', passed: false, error: err.message };
  }
}
