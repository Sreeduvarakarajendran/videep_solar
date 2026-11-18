import fs from 'fs';
import path from 'path';
import { 
  quotationPdfService, 
  buildPdfFromJpegs, 
  getQuotationPdfFileName,
  getTemplateAssetsBase64,
  formatINR
} from '../src/services/quotationPdfService';
import { quotationService, QuotationCalculationResult } from '../src/services/quotationService';
import { Quotation } from '../src/types';

export async function testPhase4FivePagePdf(): Promise<{ name: string; passed: boolean; error?: string }> {
  const testName = 'Phase 4: Official Five-Page Quotation PDF & Version Control';

  try {
    // -------------------------------------------------------------------------
    // 1. Verify 5-Page Template Background Assets
    // -------------------------------------------------------------------------
    const templateDir = path.resolve(__dirname, '../assets/quotation-template');
    const expectedPages = ['page1.jpg', 'page2.jpg', 'page3.jpg', 'page4.jpg', 'page5.jpg'];

    for (const pageName of expectedPages) {
      const pagePath = path.join(templateDir, pageName);
      if (!fs.existsSync(pagePath)) {
        throw new Error(`Template asset missing: ${pageName}`);
      }
      const stat = fs.statSync(pagePath);
      if (stat.size < 50000) {
        throw new Error(`Template asset ${pageName} is suspiciously small: ${stat.size} bytes`);
      }
    }

    // -------------------------------------------------------------------------
    // 2. Load Assets and Validate Pure JS PDF 1.4 Compilation
    // -------------------------------------------------------------------------
    const assetsBase64 = await getTemplateAssetsBase64();
    if (Object.keys(assetsBase64).length !== 5) {
      throw new Error(`Expected 5 base64 assets, received ${Object.keys(assetsBase64).length}`);
    }

    const mockQuotationV1: Quotation = {
      id: 'qt_phase4_mock_001',
      organizationId: 'org_default',
      quotationNumber: 'QT-2026-8801',
      version: 1,
      quotationVersion: 1,
      leadId: 'lead_test_8801',
      customerId: 'cust_8801',
      customerName: 'K. Senthil Kumar',
      customerPhone: '+91 98422 44556',
      customerEmail: 'senthil.solar@gmail.com',
      customerAddress: '142 Avinashi Road, Peelamedu, Coimbatore 641004',
      town: 'Coimbatore, Tamil Nadu',
      consumerNumber: '031260043519',
      plantSize: '5.4 kW',
      structureType: 'Elevated HDGI Galvanized Structure',
      solarType: 'On-Grid Subsidy Rooftop Solar Plant',
      phase: '3 Phase, 10 KW',
      status: 'PENDING_ADMIN_APPROVAL',
      items: [
        {
          id: 'item_1',
          productName: 'Waaree 540W Mono PERC Solar Panels',
          quantity: 10,
          unitPrice: 18000,
          discount: 0,
          discountAmount: 0,
          taxRate: 13.8,
          taxableAmount: 180000,
          taxAmount: 24840,
          total: 204840,
        },
        {
          id: 'item_2',
          productName: 'Growatt 5kW 3-Phase Inverter',
          quantity: 1,
          unitPrice: 65000,
          discount: 0,
          discountAmount: 0,
          taxRate: 13.8,
          taxableAmount: 65000,
          taxAmount: 8970,
          total: 73970,
        },
      ],
      subtotal: 245000,
      discount: 0,
      totalDiscount: 0,
      taxableAmount: 245000,
      tax: 33810,
      totalTax: 33810,
      grandTotal: 278810,
      ebCharge: 0,
      validUntil: '2026-11-20',
      proposedCapacityKw: 5.4,
      subsidyAmountEstimated: 78000,
      nationalSubsidy: 78000,
      stateSubsidy: 0,
      netCost: 200810,
      customerNetPayable: 200810,
      createdAt: '2026-11-04T10:00:00.000Z',
      updatedAt: '2026-11-04T10:00:00.000Z',
      createdBy: 'user_tech_01',
      createdByName: 'M. Ramesh (Technical Person)',
    };

    // Test PDF file naming
    const fileNameV1 = getQuotationPdfFileName(mockQuotationV1.quotationNumber, mockQuotationV1.version || 1);
    if (fileNameV1 !== 'Videep_Solar_Quotation_QT-2026-8801.pdf') {
      throw new Error(`Unexpected v1 filename: ${fileNameV1}`);
    }

    // Generate PDF for v1
    const resultV1 = await quotationPdfService.generateFivePageQuotationPdf(mockQuotationV1, assetsBase64);
    if (!resultV1.pdfBytes || resultV1.pdfBytes.length < 500000) {
      throw new Error(`Generated PDF binary is too small: ${resultV1.pdfBytes?.length} bytes`);
    }

    // Inspect PDF binary headers, page count, and trailer
    const pdfAscii = Buffer.from(resultV1.pdfBytes).toString('latin1');
    if (!pdfAscii.startsWith('%PDF-1.4')) {
      throw new Error('PDF missing %PDF-1.4 header');
    }
    if (!pdfAscii.includes('%%EOF')) {
      throw new Error('PDF missing %%EOF marker');
    }
    if (!pdfAscii.includes('/Count 5')) {
      throw new Error('PDF does not declare 5 pages in /Pages catalog');
    }

    // Inspect Overlays inside PDF stream
    if (!pdfAscii.includes('REF: QT-2026-8801')) {
      throw new Error('PDF Page 1 text stream missing REF badge');
    }
    if (!pdfAscii.includes('K. Senthil Kumar')) {
      throw new Error('PDF Page 1 text stream missing Customer Name');
    }
    if (!pdfAscii.includes('031260043519')) {
      throw new Error('PDF Page 1 text stream missing Consumer Number');
    }
    if (!pdfAscii.includes('5.4 kW')) {
      throw new Error('PDF Page 1 text stream missing Plant Capacity');
    }
    if (!pdfAscii.includes(formatINR(278810))) {
      throw new Error('PDF Page 1 text stream missing formatted Grand Total');
    }
    if (!pdfAscii.includes(formatINR(78000))) {
      throw new Error('PDF Page 1 text stream missing PM Surya Ghar Central Subsidy');
    }
    if (!pdfAscii.includes(formatINR(200810))) {
      throw new Error('PDF Page 1 text stream missing Net Payable Cost');
    }
    if (!pdfAscii.includes('10 Nos')) {
      throw new Error('PDF Page 3 text stream missing Solar Modules quantity overlay');
    }
    if (!pdfAscii.includes('1 Nos')) {
      throw new Error('PDF Page 3 text stream missing Inverter quantity overlay');
    }

    // -------------------------------------------------------------------------
    // 3. Strict Approval Guard Verification
    // -------------------------------------------------------------------------
    let approvalErrorCaught = false;
    try {
      await quotationPdfService.shareQuotationPdf(resultV1.localUri, mockQuotationV1);
    } catch (err: any) {
      if (err.message.includes('Proposal Locked') || err.message.includes('Admin approval')) {
        approvalErrorCaught = true;
      }
    }
    if (!approvalErrorCaught) {
      throw new Error('Strict Approval Guard failed: Unapproved quotation was permitted to be shared!');
    }

    // -------------------------------------------------------------------------
    // 4. Version Control (v1 -> v2) Simulation
    // -------------------------------------------------------------------------
    const updatedCalc: QuotationCalculationResult = {
      items: [
        {
          id: 'item_1',
          productName: 'Waaree 540W Mono PERC Solar Panels',
          quantity: 12, // increased from 10 to 12
          unitPrice: 18000,
          discount: 5, // 5% discount applied
          discountAmount: 10800,
          taxRate: 13.8,
          taxableAmount: 205200,
          taxAmount: 28317.6,
          total: 233517.6,
        },
      ],
      subtotal: 216000,
      totalDiscount: 10800,
      taxableAmount: 205200,
      totalTax: 28317.6,
      grandTotal: 233517.6,
      subsidyAmountEstimated: 78000,
      customerNetPayable: 155517.6,
    };

    const mockQuotationV2: Quotation = {
      ...mockQuotationV1,
      version: 2,
      quotationVersion: 2,
      grandTotal: updatedCalc.grandTotal,
      taxableAmount: updatedCalc.taxableAmount,
      totalTax: updatedCalc.totalTax,
      customerNetPayable: updatedCalc.customerNetPayable,
      status: 'PENDING_ADMIN_APPROVAL',
      notes: 'v2: Re-engineered system to 12 modules with 5% commercial discount',
    };

    const fileNameV2 = getQuotationPdfFileName(mockQuotationV2.quotationNumber, mockQuotationV2.version || 2);
    if (fileNameV2 !== 'Videep_Solar_Quotation_QT-2026-8801_v2.pdf') {
      throw new Error(`Unexpected v2 filename: ${fileNameV2}`);
    }

    const resultV2 = await quotationPdfService.generateFivePageQuotationPdf(mockQuotationV2, assetsBase64);
    const pdfAsciiV2 = Buffer.from(resultV2.pdfBytes).toString('latin1');
    if (!pdfAsciiV2.includes('\\(v2\\)') && !pdfAsciiV2.includes('(v2)')) {
      throw new Error('PDF Page 1 text stream missing (v2) tag in REF badge');
    }

    // -------------------------------------------------------------------------
    // 5. Approved Proposal Sharing
    // -------------------------------------------------------------------------
    const mockApprovedQuotation: Quotation = {
      ...mockQuotationV2,
      status: 'APPROVED',
      approvedBy: 'admin_user_01',
      approvedByName: 'Balravi (Operations Manager)',
      approvedAt: new Date().toISOString(),
    };

    // sharing simulation should not throw error when quote is APPROVED
    // (mock sharing environment check)
    let approvedShareBlocked = false;
    try {
      await quotationPdfService.shareQuotationPdf(resultV2.localUri, mockApprovedQuotation);
    } catch (err: any) {
      if (err.message.includes('Proposal Locked')) {
        approvedShareBlocked = true;
      }
    }
    if (approvedShareBlocked) {
      throw new Error('Approved quotation was incorrectly blocked from sharing');
    }

    return { name: testName, passed: true };
  } catch (error: any) {
    return { name: testName, passed: false, error: error.message };
  }
}
