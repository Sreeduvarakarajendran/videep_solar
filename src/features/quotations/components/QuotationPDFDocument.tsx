import React from 'react';
import { Quotation, QuotationTemplate } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import { sanitizeText } from '@/lib/sanitizer';

// Official 5-Page Quotation Template Assets
import page1Img from '@/assets/quotation-template/page1.png';
import page2Img from '@/assets/quotation-template/page2.jpg';
import page3Img from '@/assets/quotation-template/page3.jpg';
import page4Img from '@/assets/quotation-template/page4.jpg';
import page5Img from '@/assets/quotation-template/page5.jpg';

interface QuotationPDFDocumentProps {
  quotation: Quotation;
  template?: QuotationTemplate | null;
  activePage?: number; // 0 for all pages, or 1..5 for single page view
}

export const QuotationPDFDocument: React.FC<QuotationPDFDocumentProps> = ({
  quotation,
  template,
  activePage = 0,
}) => {
  const quotationLocation = quotation.quotationLocation || 'COIMBATORE';
  const companyName = quotation.companyName || template?.companyInfo?.name || 'VIDEEP SOLAR SYSTEMS';
  const companyAddress = quotation.companyAddress || template?.companyInfo?.address || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU';
  const companyGstin = quotation.companyGstin || template?.companyInfo?.gstin || '33AWHPJ4746N1Z6';
  const contactPerson = quotation.contactPerson || 'BALRAVI';
  const contactDesignation = quotation.contactDesignation || 'Operations';
  const contactPhone = quotation.contactPhone || template?.companyInfo?.phone || '99244010555';
  const secondaryPhone = quotation.secondaryPhone || '7010024251';
  const contactEmail = quotation.contactEmail || template?.companyInfo?.email || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM';
  const approvedBy = quotation.approvedBy || 'BALRAVI';
  const managingDirector = quotation.managingDirector || 'K JEYANTHI';
  const managingDirectorPhone = quotation.managingDirectorPhone || '7010128898';

  const bankAccountName = quotation.bankAccountName || template?.companyInfo?.bankDetails?.accountName || 'VIDEEP SOLAR SYSTEMS';
  const bankAccountNumber = quotation.bankAccountNumber || template?.companyInfo?.bankDetails?.accountNumber || '1748010000000750';
  const bankName = quotation.bankName || template?.companyInfo?.bankDetails?.bankName || 'KARUR VYSYA BANK';
  const bankIfscCode = quotation.bankIfscCode || template?.companyInfo?.bankDetails?.ifscCode || 'KVBL0001748';
  const bankBranch = quotation.bankBranch || template?.companyInfo?.bankDetails?.branch || 'SARAVANAMPATTI, COIMBATORE';

  // Check if current quotation matches the default pre-printed Coimbatore profile on page5.jpg
  const normPhone = (contactPhone || '').replace(/\D/g, '');
  const isCoimbatorePhone = !normPhone || normPhone.endsWith('99244010555') || normPhone === '99244010555';

  const isDefaultCoimbatore = (quotationLocation.toUpperCase() === 'COIMBATORE') &&
    bankAccountNumber === '1748010000000750' &&
    bankIfscCode === 'KVBL0001748' &&
    bankName === 'KARUR VYSYA BANK' &&
    companyGstin === '33AWHPJ4746N1Z6' &&
    isCoimbatorePhone;

  // Derive dynamic values
  const customerName = sanitizeText(quotation.customerName || 'Client Name');
  const customerPhone = quotation.customerPhone || 'N/A';
  const customerEmail = quotation.customerEmail || '—';
  const town = quotation.town || quotation.customerAddress || 'Coimbatore, Tamil Nadu';
  const consumerNumber = quotation.consumerNumber || (quotation as any).ebBill || '095780101519';
  const plantSize = quotation.plantSize || '4.3 kW';
  const structureType = quotation.structureType || 'GI Mounting Structure';
  const solarType = quotation.solarType || 'On-Grid Subsidy Solar Power Plant';
  const phase = quotation.phase || '3 Phase, 10 KW';

  // Cost calculations
  const subtotal = quotation.subtotal || quotation.taxableAmount || (quotation.grandTotal ? Math.round(quotation.grandTotal / 1.138) : 0);
  const ebCharge = quotation.ebCharge || 0;
  const grandTotal = quotation.grandTotal || 0;
  const nationalSubsidy = quotation.nationalSubsidy !== undefined ? quotation.nationalSubsidy : 78000;
  const stateSubsidy = quotation.stateSubsidy !== undefined ? quotation.stateSubsidy : 22000;
  const totalSubsidy = nationalSubsidy + stateSubsidy;
  const netCost = quotation.netCost !== undefined ? quotation.netCost : Math.max(0, grandTotal - totalSubsidy);

  // BOM quantities from items & Page 3 product specifications
  const p3 = quotation.page3ProductDetails;
  const moduleItem = quotation.items?.find(it => 
    it.productName?.toLowerCase().includes('module') || 
    it.productName?.toLowerCase().includes('panel')
  );
  const modulesQty = p3?.solarModules?.quantity ?? (moduleItem?.quantity || 7);

  const inverterItem = quotation.items?.find(it => 
    it.productName?.toLowerCase().includes('inverter')
  );
  const inverterQty = p3?.solarInverter?.quantity ?? (inverterItem?.quantity || 1);

  const showPage = (pageNum: number) => {
    return activePage === 0 || activePage === pageNum;
  };

  return (
    <div 
      id="quotation-print-area" 
      className="w-full max-w-4xl mx-auto space-y-8 print:space-y-0 print:w-full print:max-w-none print:p-0 print:m-0"
    >
      {/* =========================================================================
          PAGE 1: SOLAR QUOTATION — COVER, CUSTOMER DETAILS & FINANCIAL BREAKDOWN
          ========================================================================= */}
      {showPage(1) && (
        <div 
          className="quotation-page print-page relative w-full aspect-[682/1024] bg-white rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none print:aspect-auto print:w-full print:h-[100vh] border border-slate-200 print:border-none select-text"
          style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
        >
          {/* Base Template Image */}
          <img 
            src={page1Img} 
            alt="Quotation Page 1 Template" 
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />

          {/* Quotation Reference Badge (Top Right Sub-header) */}
          <div className="absolute top-[2.2%] right-[4%] text-right font-sans text-[9px] sm:text-[10px] text-slate-700 bg-white/80 px-2 py-0.5 rounded shadow-xs backdrop-blur-xs">
            <span className="font-bold text-slate-900">REF: {quotation.quotationNumber}</span>
            {quotation.version && quotation.version > 1 && (
              <span className="ml-1 text-amber-600 font-bold">(v{quotation.version})</span>
            )}
          </div>

          {/* Dynamic Overlay 1: CUSTOMER DETAILS TABLE */}
          {/* Column x starts at 44.5%, width 51%, with pl-2.5 so all 9 values start at the exact same horizontal position */}
          {/* Row 1: Customer Name */}
          <div 
            className="absolute top-[25.78%] left-[44.5%] w-[51%] h-[2.73%] flex items-center pl-2.5 font-semibold text-slate-900 text-[10px] sm:text-xs truncate"
            title={customerName}
          >
            <span className="truncate">{customerName}</span>
          </div>

          {/* Row 2: Mobile No. */}
          <div 
            className="absolute top-[28.61%] left-[44.5%] w-[51%] h-[2.64%] flex items-center pl-2.5 font-medium text-slate-900 text-[10px] sm:text-xs truncate"
            title={customerPhone}
          >
            <span className="truncate">{customerPhone}</span>
          </div>

          {/* Row 3: Email ID */}
          <div 
            className="absolute top-[31.35%] left-[44.5%] w-[51%] h-[2.73%] flex items-center pl-2.5 font-medium text-slate-900 text-[10px] sm:text-xs truncate"
            title={customerEmail}
          >
            <span className="truncate">{customerEmail}</span>
          </div>

          {/* Row 4: Town */}
          <div 
            className="absolute top-[34.18%] left-[44.5%] w-[51%] h-[2.73%] flex items-center pl-2.5 font-medium text-slate-900 text-[10px] sm:text-xs truncate"
            title={town}
          >
            <span className="truncate">{town}</span>
          </div>

          {/* Row 5: Consumer No. */}
          <div 
            className="absolute top-[37.01%] left-[44.5%] w-[51%] h-[2.73%] flex items-center pl-2.5 font-semibold text-slate-900 text-[10px] sm:text-xs truncate"
            title={consumerNumber}
          >
            <span className="truncate">{consumerNumber}</span>
          </div>

          {/* Row 6: Plant Size */}
          <div 
            className="absolute top-[39.84%] left-[44.5%] w-[51%] h-[2.73%] flex items-center pl-2.5 font-bold text-emerald-900 text-[10px] sm:text-xs truncate"
            title={plantSize}
          >
            <span className="truncate">{plantSize}</span>
          </div>

          {/* Row 7: Structure Type */}
          <div 
            className="absolute top-[42.68%] left-[44.5%] w-[51%] h-[2.73%] flex items-center pl-2.5 font-medium text-slate-900 text-[10px] sm:text-xs truncate"
            title={structureType}
          >
            <span className="truncate">{structureType}</span>
          </div>

          {/* Row 8: Solar Type */}
          <div 
            className="absolute top-[45.51%] left-[44.5%] w-[51%] h-[2.83%] flex items-center pl-2.5 font-medium text-slate-900 text-[10px] sm:text-xs truncate"
            title={solarType}
          >
            <span className="truncate">{solarType}</span>
          </div>

          {/* Row 9: Phase */}
          <div 
            className="absolute top-[48.44%] left-[44.5%] w-[51%] h-[2.73%] flex items-center pl-2.5 font-medium text-slate-900 text-[10px] sm:text-xs truncate"
            title={phase}
          >
            <span className="truncate">{phase}</span>
          </div>

          {/* Dynamic Overlay 2: COST DETAILS TABLE */}
          {/* Row 1: Subtotal */}
          <div className="absolute top-[56.54%] left-[56.5%] w-[39.5%] h-[3.32%] flex items-center justify-end pr-3 text-[10px] sm:text-xs font-sans font-semibold text-slate-900">
            <span>{formatCurrencyINR(subtotal).replace('₹', '').trim()}</span>
          </div>

          {/* Row 2: EB Charge */}
          <div className="absolute top-[59.96%] left-[56.5%] w-[39.5%] h-[3.03%] flex items-center justify-end pr-3 text-[10px] sm:text-xs font-sans font-medium text-slate-900">
            <span>{ebCharge > 0 ? formatCurrencyINR(ebCharge).replace('₹', '').trim() : 'Included'}</span>
          </div>

          {/* Row 3: Grand Total */}
          <div className="absolute top-[63.09%] left-[56.5%] w-[39.5%] h-[3.71%] flex items-center justify-end pr-3 text-xs sm:text-sm font-sans font-bold text-slate-950">
            <span>{formatCurrencyINR(grandTotal).replace('₹', '').trim()}</span>
          </div>

          {/* Dynamic Overlay 3: SUBSIDY & NET COST TABLE */}
          {/* Row 1: National Subsidy */}
          <div className="absolute top-[71.88%] left-[56.5%] w-[39.5%] h-[3.32%] flex items-center justify-end pr-3 text-[10px] sm:text-xs font-sans font-semibold text-emerald-800">
            <span>{formatCurrencyINR(nationalSubsidy).replace('₹', '').trim()}</span>
          </div>

          {/* Row 2: State Subsidy */}
          <div className="absolute top-[75.29%] left-[56.5%] w-[39.5%] h-[3.12%] flex items-center justify-end pr-3 text-[10px] sm:text-xs font-sans font-semibold text-emerald-800">
            <span>{stateSubsidy > 0 ? formatCurrencyINR(stateSubsidy).replace('₹', '').trim() : '0.00'}</span>
          </div>

          {/* Net Cost Highlight Box */}
          <div className="absolute top-[78.52%] left-[56.5%] w-[39.5%] h-[4.30%] flex items-center justify-end pr-3 text-sm sm:text-base font-sans font-black text-slate-950">
            <span>{formatCurrencyINR(netCost).replace('₹', '').trim()}</span>
          </div>

          {/* Dynamic Overlay 4: COMPANY DETAILS (Bottom Right) */}
          <div className="absolute top-[88.3%] left-[64%] w-[31%] h-[2.3%] flex items-center text-slate-900 font-semibold text-[8px] sm:text-[10px] truncate font-sans">
            <span>{companyAddress}</span>
          </div>
          <div className="absolute top-[91.0%] left-[64%] w-[31%] h-[2.3%] flex items-center font-sans font-bold text-slate-900 text-[8px] sm:text-[10px] truncate">
            <span>{contactPerson ? `${contactPerson} (${contactDesignation}): ` : ''}{contactPhone}</span>
          </div>
          <div className="absolute top-[93.7%] left-[64%] w-[31%] h-[2.3%] flex items-center text-slate-900 font-medium text-[8px] sm:text-[10px] truncate font-sans">
            <span>{contactEmail}</span>
          </div>
        </div>
      )}

      {/* =========================================================================
          PAGE 2: WARRANTY — OFFICIAL TIER-1 POWER & SYSTEM PERFORMANCE GUARANTEE
          ========================================================================= */}
      {showPage(2) && (
        <div 
          className="quotation-page print-page relative w-full aspect-[682/1024] bg-white rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none print:aspect-auto print:w-full print:h-[100vh] border border-slate-200 print:border-none"
          style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
        >
          <img 
            src={page2Img} 
            alt="Quotation Page 2 - Warranty" 
            className="w-full h-full object-contain pointer-events-none"
          />
        </div>
      )}

      {/* =========================================================================
          PAGE 3: PROPOSAL FOR SOLAR SYSTEM — EQUIPMENT BOM SPECIFICATION TABLE
          ========================================================================= */}
      {showPage(3) && (
        <div 
          className="quotation-page print-page relative w-full aspect-[682/1024] bg-white rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none print:aspect-auto print:w-full print:h-[100vh] border border-slate-200 print:border-none"
          style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
        >
          <img 
            src={page3Img} 
            alt="Quotation Page 3 - Proposal BOM" 
            className="w-full h-full object-contain pointer-events-none"
          />

          {/* Dynamic Plant Capacity in Header Banner (Centered seamlessly inside banner gap) */}
          <div className="absolute top-[11.33%] left-[54.98%] w-[15.69%] h-[2.64%] flex items-center justify-center font-bold text-[#FFE600] text-xs sm:text-sm tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] pointer-events-none select-none font-sans">
            <span>{plantSize.toUpperCase().includes('KW') ? plantSize : `${plantSize} kW`}</span>
          </div>

          {/* Dynamic Quantity Column (All 10 rows with 100% identical Open Sans font, size, weight, and center alignment) */}
          {/* Master template page3.jpg pre-prints official product names, specifications, brand logos, and photos */}
          {[
            { top: '20.21%', height: '7.62%', text: `${modulesQty} Nos` },
            { top: '28.12%', height: '6.54%', text: `${inverterQty} Nos` },
            { top: '35.06%', height: '7.32%', text: '1 No' },
            { top: '42.68%', height: '7.42%', text: '1 No' },
            { top: '50.39%', height: '7.32%', text: '1 No' },
            { top: '58.11%', height: '4.98%', text: 'As Req' },
            { top: '63.48%', height: '6.25%', text: plantSize.toUpperCase().includes('KW') ? plantSize : `${plantSize} kW` },
            { top: '70.12%', height: '4.88%', text: 'As Req' },
            { top: '75.39%', height: '4.88%', text: 'As Req' },
            { top: '80.66%', height: '4.79%', text: '3 Nos' },
          ].map((item, idx) => (
            <div 
              key={idx}
              className="absolute left-[87.83%] w-[9.53%] flex items-center justify-center font-bold text-slate-900 text-[11px] sm:text-[12.5px] tracking-tight leading-none pointer-events-none select-none font-sans"
              style={{ top: item.top, height: item.height }}
            >
              <span>{item.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* =========================================================================
          PAGE 4: PAYMENT TERMS & 14 COMMERCIAL TERMS & CONDITIONS
          ========================================================================= */}
      {showPage(4) && (
        <div 
          className="quotation-page print-page relative w-full aspect-[682/1024] bg-white rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none print:aspect-auto print:w-full print:h-[100vh] border border-slate-200 print:border-none"
          style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
        >
          <img 
            src={page4Img} 
            alt="Quotation Page 4 - Payment Terms & Conditions" 
            className="w-full h-full object-contain pointer-events-none"
          />
        </div>
      )}

      {/* =========================================================================
          PAGE 5: BANK DETAILS, EXECUTIVE AUTHORIZATIONS & UPI QR CODE
          ========================================================================= */}
      {showPage(5) && (
        <div 
          className="quotation-page print-page relative w-full aspect-[682/1024] bg-white rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none print:aspect-auto print:w-full print:h-[100vh] border border-slate-200 print:border-none"
          style={{ breakAfter: 'auto' }}
        >
          <img 
            src={page5Img} 
            alt="Quotation Page 5 - Bank Details & Signatures" 
            className="w-full h-full object-contain pointer-events-none"
          />

          {/* When default Coimbatore profile is selected and unmodified, DO NOT draw white rectangles over the template.
              Only draw overlays when NOT default Coimbatore (e.g. Tirunelveli, Chennai, or custom bank details) */}
          {!isDefaultCoimbatore && (
            <>
              {/* Dynamic Bank Details Overlays (Only if bank details changed from default) */}
              {(bankAccountNumber !== '1748010000000750' || bankIfscCode !== 'KVBL0001748' || bankName !== 'KARUR VYSYA BANK') && (
                <>
                  <div className="absolute top-[28.5%] left-[36%] w-[60%] h-[4.2%] flex items-center px-2 bg-white font-sans font-bold text-[#002244] text-[11px] sm:text-[13px] truncate">
                    <span>{bankAccountName}</span>
                  </div>
                  <div className="absolute top-[32.9%] left-[36%] w-[60%] h-[4.2%] flex items-center px-2 bg-white font-sans font-bold text-[#002244] text-[11px] sm:text-[13px] tracking-wide truncate">
                    <span>{bankAccountNumber}</span>
                  </div>
                  <div className="absolute top-[37.3%] left-[36%] w-[60%] h-[4.2%] flex items-center px-2 bg-white font-sans font-bold text-[#002244] text-[11px] sm:text-[13px] tracking-wider truncate">
                    <span>{bankIfscCode}</span>
                  </div>
                  <div className="absolute top-[41.7%] left-[36%] w-[60%] h-[4.2%] flex items-center px-2 bg-white font-sans font-bold text-[#002244] text-[11px] sm:text-[13px] truncate">
                    <span>{bankName}</span>
                  </div>
                  <div className="absolute top-[46.1%] left-[36%] w-[60%] h-[4.4%] flex items-center px-2 bg-white font-sans font-bold text-[#002244] text-[10px] sm:text-[12px] truncate">
                    <span>{bankBranch}</span>
                  </div>
                </>
              )}

              {/* Dynamic Contact No - Row 1 aligned with Phone Icon 1 */}
              <div className="absolute top-[57.3%] left-[11.8%] w-[33.0%] h-[2.5%] flex items-center px-1 bg-white font-sans font-bold text-[#002244] text-[10.5px] sm:text-[12px] truncate">
                <span className="truncate">{contactPhone}</span>
              </div>

              {/* Dynamic Contact No - Row 2 aligned with Phone Icon 2 */}
              <div className="absolute top-[60.5%] left-[11.8%] w-[33.0%] h-[2.5%] flex items-center px-1 bg-white font-sans font-bold text-[#002244] text-[10.5px] sm:text-[12px] truncate">
                <span className="truncate">{secondaryPhone || '7010024251'}</span>
              </div>

              {/* Dynamic Mail ID Box (Mask email text area only, preserving pre-printed green header & envelope icon) */}
              <div className="absolute top-[68.8%] left-[11.2%] w-[33.5%] h-[2.8%] flex items-center px-1 bg-white font-sans font-bold text-[#002244] text-[9.5px] sm:text-[10.5px] truncate">
                <span className="truncate">{contactEmail}</span>
              </div>

              {/* Dynamic Approved By if not default Balravi */}
              {approvedBy && approvedBy.toUpperCase() !== 'BALRAVI' && (
                <div className="absolute top-[57.1%] left-[54.8%] w-[20.0%] h-[2.6%] flex items-center px-1 bg-white font-sans font-bold text-[#002244] text-[10.5px] sm:text-[12px] truncate">
                  <span className="truncate">{approvedBy}</span>
                </div>
              )}

              {/* Dynamic Managing Director if not K Jeyanthi */}
              {managingDirector && managingDirector.toUpperCase() !== 'K JEYANTHI' && (
                <div className="absolute top-[64.8%] left-[54.8%] w-[20.0%] h-[2.6%] flex items-center px-1 bg-white font-sans font-bold text-[#002244] text-[10.5px] sm:text-[12px] truncate">
                  <span className="truncate">{managingDirector}</span>
                </div>
              )}

              {/* Dynamic MD Contact Number if not 7010128898 */}
              {managingDirectorPhone && managingDirectorPhone.replace(/\D/g, '') !== '7010128898' && (
                <div className="absolute top-[68.5%] left-[54.8%] w-[20.0%] h-[2.6%] flex items-center px-1 bg-white font-sans font-bold text-[#002244] text-[10px] sm:text-[11.5px] truncate">
                  <span className="truncate">{managingDirectorPhone}</span>
                </div>
              )}

              {/* Dynamic Location Pill - Line 1 (only if company name changed from default VIDEEP SOLAR SYSTEMS) */}
              {companyName && companyName.toUpperCase() !== 'VIDEEP SOLAR SYSTEMS' && (
                <div className="absolute top-[76.0%] left-[13.8%] w-[21.0%] h-[2.0%] flex items-center bg-white font-sans font-bold text-[#002244] text-[9.5px] sm:text-[10.5px] uppercase tracking-wide truncate">
                  <span className="truncate">{companyName}</span>
                </div>
              )}

              {/* Dynamic Location Pill - Mask ONLY Line 2 (COIMBATORE -> {LOCATION}) with white background, leaving Line 1 VIDEEP SOLAR SYSTEMS, pin icon, and pill borders 100% original */}
              {quotationLocation.toUpperCase() !== 'COIMBATORE' && (
                <div className="absolute top-[78.0%] left-[13.8%] w-[21.0%] h-[2.0%] flex items-center bg-white font-sans font-extrabold text-[#002244] text-[10px] sm:text-[11.5px] uppercase tracking-wide truncate">
                  <span className="truncate">{quotationLocation}</span>
                </div>
              )}

              {/* Dynamic GST Pill - Mask ONLY Line 2 if GSTIN was customized from default 33AWHPJ4746N1Z6 */}
              {companyGstin && companyGstin.replace(/\s+/g, '').toUpperCase() !== '33AWHPJ4746N1Z6' && (
                <div className="absolute top-[78.0%] left-[64.5%] w-[22.0%] h-[2.0%] flex items-center bg-white font-sans font-extrabold text-[#002244] text-[9.5px] sm:text-[11px] uppercase tracking-wide truncate">
                  <span className="truncate">{companyGstin}</span>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
