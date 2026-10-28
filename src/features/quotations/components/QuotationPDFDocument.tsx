import React from 'react';
import logoImg from '@/assets/logo.png';
import { Quotation, QuotationTemplate } from '@/types';

interface QuotationPDFDocumentProps {
  quotation: Quotation;
  template?: QuotationTemplate | null;
}

export const QuotationPDFDocument: React.FC<QuotationPDFDocumentProps> = ({
  quotation,
  template,
}) => {
  const company = template?.companyInfo || {
    name: 'VIDEEP SOLAR SYSTEMS PRIVATE LIMITED',
    tagline: 'Leading Solar EPC, Rooftop Power Plants & Energy Solutions',
    address: '402, Titanium City Centre, Anand Nagar Road, Prahlad Nagar, Ahmedabad, Gujarat - 380015',
    phone: '+91 98250 12345 / +91 79 4001 2345',
    email: 'sales@videepsolar.com',
    website: 'https://videepsolar.com',
    gstin: '24AAACV1234A1Z7',
    pan: 'AAACV1234A',
    bankDetails: {
      bankName: 'HDFC Bank Ltd',
      accountName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
      accountNumber: '50200088992211',
      ifscCode: 'HDFC0001234',
      branch: 'Prahlad Nagar Branch, Ahmedabad',
    },
  };

  const termsList = quotation.termsAndConditions
    ? quotation.termsAndConditions.split('\n').filter(t => t.trim())
    : template?.defaultTerms || [
        '20% Advance on order confirmation, 70% against delivery of modules & inverters, 10% post-commissioning & net-metering.',
        '25-Year Performance Warranty on Solar PV Modules (Tier-1 Mono PERC), 5-Year Standard Inverter Warranty.',
        'Net metering liaison with state DISCOM included as per Solar Policy.',
      ];

  const signatory = template?.signatureInfo || {
    signatoryName: 'Authorized Solar Engineering Signatory',
    signatoryDesignation: 'Head of Commercial & EPC Projects',
  };

  const footer = template?.footerText || 
    'CIN: U40106GJ2020PTC112345 • ISO 9001:2015 Certified Clean Energy Systems Provider • GEDA Channel Partner';

  return (
    <div id="quotation-print-area" className="bg-white text-slate-900 p-8 sm:p-12 max-w-4xl mx-auto shadow-2xl print:shadow-none print:p-0 print:max-w-none text-xs font-sans border border-slate-200 print:border-none">
      {/* 1. Header with Logo & Company Branding */}
      <div className="flex flex-col sm:flex-row justify-between items-start pb-6 border-b-2 border-amber-500 gap-4">
        <div className="space-y-1.5 max-w-md">
          <div className="flex items-center gap-3">
            <img 
              src={logoImg} 
              alt="Videep Solar" 
              className="h-12 w-auto object-contain"
            />
            <div>
              <h1 className="text-base font-black tracking-tight text-slate-950 uppercase leading-none">
                {company.name}
              </h1>
              {company.tagline && (
                <p className="text-[10px] text-amber-600 font-bold tracking-wide mt-0.5">
                  {company.tagline}
                </p>
              )}
            </div>
          </div>
          <p className="text-[11px] text-slate-600 leading-relaxed pt-1">
            {company.address}
          </p>
          <div className="text-[10px] text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5 font-medium">
            <span>Phone: {company.phone}</span>
            <span>•</span>
            <span>Email: {company.email}</span>
            {company.website && (
              <>
                <span>•</span>
                <span>Web: {company.website}</span>
              </>
            )}
          </div>
          <div className="text-[10px] font-mono text-slate-700 font-semibold pt-0.5">
            <span>GSTIN: {company.gstin}</span>
            {company.pan && <span className="ml-3">PAN: {company.pan}</span>}
          </div>
        </div>

        {/* Quotation Metadata Badge */}
        <div className="text-right sm:self-start bg-slate-50 p-3.5 rounded-lg border border-slate-200 min-w-[200px]">
          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest block">
            COMMERCIAL QUOTATION
          </span>
          <div className="text-base font-black font-mono text-slate-900 pt-0.5">
            {quotation.quotationNumber}
          </div>
          <div className="text-[11px] text-slate-600 pt-1 space-y-0.5">
            <div>
              <span className="text-slate-500">Date:</span>{' '}
              <span className="font-semibold text-slate-800">
                {new Date(quotation.createdAt || Date.now()).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Valid Until:</span>{' '}
              <span className="font-semibold text-amber-700">
                {quotation.validUntil 
                  ? new Date(quotation.validUntil).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })
                  : '15 Days'}
              </span>
            </div>
            {quotation.opportunityNumber && (
              <div>
                <span className="text-slate-500">Ref OPP:</span>{' '}
                <span className="font-mono font-semibold text-slate-800">
                  {quotation.opportunityNumber}
                </span>
              </div>
            )}
            <div>
              <span className="text-slate-500">Sales Rep:</span>{' '}
              <span className="font-semibold text-slate-800">
                {quotation.assignedSalespersonName}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Customer Information Block */}
      <div className="my-6 p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">
            QUOTATION ISSUED TO:
          </span>
          <h2 className="text-sm font-bold text-slate-950">
            {quotation.customerName}
          </h2>
          {quotation.customerAddress && (
            <p className="text-[11px] text-slate-600 leading-relaxed max-w-sm">
              {quotation.customerAddress}
            </p>
          )}
          <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-3 pt-0.5 font-medium">
            <span>Phone: {quotation.customerPhone}</span>
            {quotation.customerEmail && (
              <>
                <span>•</span>
                <span>Email: {quotation.customerEmail}</span>
              </>
            )}
          </div>
        </div>

        <div className="text-left sm:text-right font-mono text-[11px] space-y-1 sm:self-center">
          {quotation.customerGstin && (
            <div>
              <span className="text-slate-500">Customer GSTIN:</span>{' '}
              <span className="font-bold text-slate-900">{quotation.customerGstin}</span>
            </div>
          )}
          {quotation.customerPan && (
            <div>
              <span className="text-slate-500">Customer PAN:</span>{' '}
              <span className="font-semibold text-slate-800">{quotation.customerPan}</span>
            </div>
          )}
          <div>
            <span className="text-slate-500">Status:</span>{' '}
            <span className="font-bold px-2 py-0.5 rounded text-[10px] bg-amber-100 text-amber-800 border border-amber-300">
              {quotation.status}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Products & Pricing Line Items Table */}
      <div className="mb-6 overflow-hidden rounded-lg border border-slate-300">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-slate-900 text-white font-bold text-[10px] uppercase tracking-wider">
            <tr>
              <th className="py-2.5 px-3 w-10 text-center">#</th>
              <th className="py-2.5 px-3">Item & Technical Specification</th>
              <th className="py-2.5 px-2 text-center w-16">HSN</th>
              <th className="py-2.5 px-2 text-center w-14">Qty</th>
              <th className="py-2.5 px-3 text-right w-24">Unit Price (₹)</th>
              <th className="py-2.5 px-2 text-right w-16">Disc (%)</th>
              <th className="py-2.5 px-2 text-right w-16">GST (%)</th>
              <th className="py-2.5 px-3 text-right w-28">Amount (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {quotation.items.map((item, idx) => (
              <tr key={item.id || idx} className="hover:bg-slate-50/50">
                <td className="py-2.5 px-3 text-center text-slate-500 font-mono">
                  {idx + 1}
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-bold text-slate-900">{item.productName}</div>
                  {item.description && (
                    <div className="text-[10px] text-slate-500 leading-relaxed mt-0.5">
                      {item.description}
                    </div>
                  )}
                </td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-600">
                  {item.hsnSacCode || '8541'}
                </td>
                <td className="py-2.5 px-2 text-center font-semibold text-slate-900">
                  {item.quantity}
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                  {item.unitPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-600">
                  {(item.discount || 0) > 0 ? `${item.discount}%` : '-'}
                </td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-600">
                  {item.taxRate}%
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                  {item.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 4. Financial Calculation Summary & Bank Details */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-6 border-b border-slate-200">
        {/* Bank & Payment Details */}
        <div className="w-full sm:w-1/2 p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
            RTGS / NEFT / IMPS REMITTANCE DETAILS
          </span>
          {company.bankDetails ? (
            <div className="text-[11px] font-mono text-slate-700 space-y-0.5">
              <div>Bank: <span className="font-bold text-slate-900">{company.bankDetails.bankName}</span></div>
              <div>Account Name: <span className="font-semibold text-slate-900">{company.bankDetails.accountName}</span></div>
              <div>A/C Number: <span className="font-bold text-slate-900">{company.bankDetails.accountNumber}</span></div>
              <div>IFSC Code: <span className="font-bold text-amber-800">{company.bankDetails.ifscCode}</span></div>
              <div>Branch: <span className="text-slate-600">{company.bankDetails.branch}</span></div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">Contact accounting for direct bank payment details.</p>
          )}
          {quotation.notes && (
            <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-600">
              <span className="font-bold text-slate-700">Project Notes: </span>
              <span>{quotation.notes}</span>
            </div>
          )}
        </div>

        {/* Calculation Table */}
        <div className="w-full sm:w-1/2 max-w-sm ml-auto space-y-1.5 text-slate-700 text-[11px]">
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-600">Subtotal (Item Totals):</span>
            <span className="font-mono font-semibold text-slate-900">
              ₹{quotation.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex justify-between py-1 border-b border-slate-100 text-emerald-700">
            <span>Total Discount:</span>
            <span className="font-mono font-semibold">
              -₹{quotation.totalDiscount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex justify-between py-1 border-b border-slate-100 font-semibold text-slate-800">
            <span>Taxable Amount:</span>
            <span className="font-mono">
              ₹{quotation.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex justify-between py-1 border-b border-slate-100 text-slate-700">
            <span>Total GST / Tax:</span>
            <span className="font-mono font-semibold">
              +₹{quotation.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="flex justify-between py-2.5 px-3 bg-amber-500/10 rounded-md border border-amber-500/30 text-slate-950 font-bold text-sm mt-2">
            <span className="uppercase tracking-tight text-xs font-black">Grand Total:</span>
            <span className="font-mono font-black text-amber-700">
              ₹{quotation.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <p className="text-[10px] text-right text-slate-500 italic pt-0.5">
            Prices are in Indian Rupees (INR) inclusive of composite GST.
          </p>
        </div>
      </div>

      {/* 5. Terms & Conditions */}
      <div className="my-6">
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-900 mb-2">
          TERMS & CONDITIONS:
        </h3>
        <ol className="list-decimal pl-4 space-y-1 text-[10px] text-slate-600 leading-relaxed">
          {termsList.map((term, i) => (
            <li key={i}>{term}</li>
          ))}
        </ol>
      </div>

      {/* 6. Signature & Acceptance Block */}
      <div className="mt-8 pt-4 flex flex-row justify-between items-end border-t border-slate-200">
        <div className="space-y-4">
          <p className="text-[10px] text-slate-500 font-medium">Customer Acceptance & Seal:</p>
          <div className="h-10 w-44 border-b border-dashed border-slate-400"></div>
          <p className="text-[10px] text-slate-700 font-semibold">Authorized Signature / Date</p>
        </div>

        <div className="text-right space-y-2">
          <p className="text-[10px] text-slate-500 font-medium">For {company.name}</p>
          <div className="h-10 flex items-center justify-end">
            <span className="font-serif italic text-amber-800 text-sm font-bold opacity-80">
              Videep Solar EPC Authority
            </span>
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-950">{signatory.signatoryName}</div>
            <div className="text-[10px] text-slate-600">{signatory.signatoryDesignation}</div>
          </div>
        </div>
      </div>

      {/* 7. Footer */}
      <div className="mt-8 pt-3 border-t border-slate-200 text-center text-[9px] text-slate-500 font-medium tracking-tight">
        {footer}
      </div>
    </div>
  );
};
