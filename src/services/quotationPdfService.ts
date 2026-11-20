import { Quotation, QuotationTemplate } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import page1Img from '@/assets/quotation-template/page1.png';
import page2Img from '@/assets/quotation-template/page2.jpg';
import page3Img from '@/assets/quotation-template/page3.jpg';
import page4Img from '@/assets/quotation-template/page4.jpg';
import page5Img from '@/assets/quotation-template/page5.jpg';

export interface GeneratePdfOptions {
  quotation: Quotation;
  template?: QuotationTemplate | null;
}

/**
 * Returns dynamic standard filename for quotation PDF download:
 * e.g., Videep_Solar_Quotation_QT-2024-TEST01.pdf
 */
export function getQuotationPdfFileName(quotationNumber?: string): string {
  const safeRef = (quotationNumber || 'QT').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `Videep_Solar_Quotation_${safeRef}.pdf`;
}

/**
 * Helper to load an image asset into an HTMLImageElement
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load quotation asset: ${src}`));
    img.src = src;
  });
}

/**
 * Helper to convert a data URL to binary Uint8Array
 */
function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1];
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Renders text with automatic truncation if it exceeds maxWidth
 */
function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let truncated = text;
  while (truncated.length > 0 && ctx.measureText(truncated + '...').width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  ctx.fillText(truncated + '...', x, y);
}

/**
 * Compiles an array of JPEG images into a standard 100% compliant PDF 1.4 binary.
 * Uses native /Filter /DCTDecode for zero quality loss and compact file size.
 */
function buildPdfFromJpegs(
  pages: Array<{ width: number; height: number; jpegBytes: Uint8Array }>
): Uint8Array {
  const parts: Uint8Array[] = [];
  const xref: number[] = [];
  let byteOffset = 0;

  function writeAscii(str: string) {
    const arr = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) {
      arr[i] = str.charCodeAt(i) & 0xff;
    }
    parts.push(arr);
    byteOffset += arr.length;
  }

  function writeBuf(buf: Uint8Array) {
    parts.push(buf);
    byteOffset += buf.length;
  }

  writeAscii('%PDF-1.4\n');

  let currentId = 3;
  const pageObjIds: number[] = [];
  const pageSpecs: Array<{
    imgId: number;
    contentId: number;
    pageId: number;
    width: number;
    height: number;
    jpegBytes: Uint8Array;
  }> = [];

  for (let i = 0; i < pages.length; i++) {
    const imgId = currentId++;
    const contentId = currentId++;
    const pageId = currentId++;
    pageObjIds.push(pageId);
    pageSpecs.push({
      imgId,
      contentId,
      pageId,
      width: pages[i].width,
      height: pages[i].height,
      jpegBytes: pages[i].jpegBytes,
    });
  }

  // Obj 1: Catalog
  xref[1] = byteOffset;
  writeAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages container
  xref[2] = byteOffset;
  const kidsStr = pageObjIds.map((id) => `${id} 0 R`).join(' ');
  writeAscii(`2 0 obj\n<< /Type /Pages /Kids [${kidsStr}] /Count ${pages.length} >>\nendobj\n`);

  // Objects for each page
  for (const p of pageSpecs) {
    // 1. Image XObject
    xref[p.imgId] = byteOffset;
    writeAscii(
      `${p.imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    writeBuf(p.jpegBytes);
    writeAscii('\nendstream\nendobj\n');

    // 2. Content stream (A4 Page: 595.28 x 841.89 points)
    const contentStr = 'q\n595.28 0 0 841.89 0 0 cm\n/Im1 Do\nQ\n';
    xref[p.contentId] = byteOffset;
    writeAscii(
      `${p.contentId} 0 obj\n<< /Length ${contentStr.length} >>\nstream\n${contentStr}endstream\nendobj\n`
    );

    // 3. Page object
    xref[p.pageId] = byteOffset;
    writeAscii(
      `${p.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im1 ${p.imgId} 0 R >> >> /Contents ${p.contentId} 0 R >>\nendobj\n`
    );
  }

  const startXref = byteOffset;
  writeAscii(`xref\n0 ${currentId}\n0000000000 65535 f \n`);
  for (let id = 1; id < currentId; id++) {
    const offsetStr = String(xref[id]).padStart(10, '0');
    writeAscii(`${offsetStr} 00000 n \n`);
  }
  writeAscii(`trailer\n<< /Size ${currentId} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`);

  // Concatenate parts into a single Uint8Array
  const totalLength = parts.reduce((acc, part) => acc + part.length, 0);
  const finalPdf = new Uint8Array(totalLength);
  let offset = 0;
  for (const part of parts) {
    finalPdf.set(part, offset);
    offset += part.length;
  }

  return finalPdf;
}

/**
 * Generates the full 5-page Videep Solar Systems quotation as a standard PDF Blob.
 * Preserves the exact template design, logo, customer details, cost details,
 * subsidy details, BOM items, and alignment.
 */
export async function generateQuotationPDF(
  quotation: Quotation,
  _template?: QuotationTemplate | null
): Promise<Blob> {
  // Ensure custom web fonts (Open Sans) are fully loaded
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {}
  }

  // Preload all 5 template background assets
  const [img1, img2, img3, img4, img5] = await Promise.all([
    loadImage(page1Img),
    loadImage(page2Img),
    loadImage(page3Img),
    loadImage(page4Img),
    loadImage(page5Img),
  ]);

  // High-resolution canvas rendering (2x retina scale: 1364 x 2048)
  const W = 1364;
  const H = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas rendering context');

  // Customer details (matching QuotationPDFDocument.tsx exactly)
  const customerName = quotation.customerName || 'Client Name';
  const customerPhone = quotation.customerPhone || 'N/A';
  const customerEmail = quotation.customerEmail || '—';
  const town = quotation.town || quotation.customerAddress || 'Coimbatore, Tamil Nadu';
  const consumerNumber = quotation.consumerNumber || (quotation as any).ebBill || '095780101519';
  const plantSize = quotation.plantSize || '4.3 kW';
  const structureType = quotation.structureType || 'GI Mounting Structure';
  const solarType = quotation.solarType || 'On-Grid Subsidy Solar Power Plant';
  const phase = quotation.phase || '3 Phase, 10 KW';

  // Cost calculations (matching QuotationPDFDocument.tsx exactly)
  const subtotal = quotation.subtotal || quotation.taxableAmount || (quotation.grandTotal ? Math.round(quotation.grandTotal / 1.138) : 0);
  const ebCharge = quotation.ebCharge || 0;
  const grandTotal = quotation.grandTotal || 0;
  const nationalSubsidy = quotation.nationalSubsidy !== undefined ? quotation.nationalSubsidy : 78000;
  const stateSubsidy = quotation.stateSubsidy !== undefined ? quotation.stateSubsidy : 22000;
  const totalSubsidy = nationalSubsidy + stateSubsidy;
  const netCost = quotation.netCost !== undefined ? quotation.netCost : Math.max(0, grandTotal - totalSubsidy);

  // Dynamic Company, Contact, Location & Bank details
  const quotationLocation = quotation.quotationLocation || 'COIMBATORE';
  const companyName = quotation.companyName || _template?.companyInfo?.name || 'VIDEEP SOLAR SYSTEMS';
  const companyAddress = quotation.companyAddress || _template?.companyInfo?.address || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU';
  const companyGstin = quotation.companyGstin || _template?.companyInfo?.gstin || '33AWHPJ4746N1Z6';
  const contactPerson = quotation.contactPerson || 'BALRAVI';
  const contactDesignation = quotation.contactDesignation || 'Operations';
  const contactPhone = quotation.contactPhone || _template?.companyInfo?.phone || '99244010555';
  const secondaryPhone = quotation.secondaryPhone || '7010024251';
  const contactEmail = quotation.contactEmail || _template?.companyInfo?.email || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM';
  const approvedBy = quotation.approvedBy || 'BALRAVI';
  const managingDirector = quotation.managingDirector || 'K JEYANTHI';
  const managingDirectorPhone = quotation.managingDirectorPhone || '7010128898';

  const bankAccountName = quotation.bankAccountName || _template?.companyInfo?.bankDetails?.accountName || 'VIDEEP SOLAR SYSTEMS';
  const bankAccountNumber = quotation.bankAccountNumber || _template?.companyInfo?.bankDetails?.accountNumber || '1748010000000750';
  const bankName = quotation.bankName || _template?.companyInfo?.bankDetails?.bankName || 'KARUR VYSYA BANK';
  const bankIfscCode = quotation.bankIfscCode || _template?.companyInfo?.bankDetails?.ifscCode || 'KVBL0001748';
  const bankBranch = quotation.bankBranch || _template?.companyInfo?.bankDetails?.branch || 'SARAVANAMPATTI, COIMBATORE';

  const normPhone = (contactPhone || '').replace(/\D/g, '');
  const isCoimbatorePhone = !normPhone || normPhone.endsWith('99244010555') || normPhone === '99244010555';

  const isDefaultCoimbatore = (quotationLocation.toUpperCase() === 'COIMBATORE') &&
    bankAccountNumber === '1748010000000750' &&
    bankIfscCode === 'KVBL0001748' &&
    bankName === 'KARUR VYSYA BANK' &&
    companyGstin === '33AWHPJ4746N1Z6' &&
    isCoimbatorePhone;

  // BOM quantities & Page 3 product specifications
  const p3 = quotation.page3ProductDetails;
  const moduleItem = quotation.items?.find((it) =>
    it.productName?.toLowerCase().includes('module') || it.productName?.toLowerCase().includes('panel')
  );
  const modulesQty = p3?.solarModules?.quantity ?? (moduleItem?.quantity || 7);

  const inverterItem = quotation.items?.find((it) =>
    it.productName?.toLowerCase().includes('inverter')
  );
  const inverterQty = p3?.solarInverter?.quantity ?? (inverterItem?.quantity || 1);

  const fontSans = '"Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const fontMono = fontSans;

  const pagesData: Array<{ width: number; height: number; jpegBytes: Uint8Array }> = [];

  // ---------------------------------------------------------------------------
  // PAGE 1: COVER, CUSTOMER DETAILS & FINANCIAL BREAKDOWN
  // ---------------------------------------------------------------------------
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img1, 0, 0, W, H);

  // 1. Quotation Reference Badge (Top Right)
  const refText = `REF: ${quotation.quotationNumber || 'QT'}`;
  ctx.font = `bold 18px ${fontMono}`;
  const refWidth = ctx.measureText(refText).width;
  const badgeRight = W * 0.96;
  const badgeTop = H * 0.022;
  const badgePadX = 12;
  const badgeW = refWidth + badgePadX * 2 + (quotation.version && quotation.version > 1 ? 55 : 0);
  const badgeH = 26;
  const badgeX = badgeRight - badgeW;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeTop, badgeW, badgeH, 6);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(refText, badgeX + badgePadX, badgeTop + badgeH / 2);

  if (quotation.version && quotation.version > 1) {
    ctx.fillStyle = '#d97706';
    ctx.font = `bold 18px ${fontSans}`;
    ctx.fillText(`(v${quotation.version})`, badgeX + badgePadX + refWidth + 6, badgeTop + badgeH / 2);
  }

  // 2. Customer Details Table (9 rows)
  // Matching QuotationPDFDocument.tsx: left-[44.5%] w-[51%] pl-2.5
  const custX = W * 0.445 + 20; // 44.5% + 10px * 2
  const maxCustW = W * 0.51 - 24;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const customerRows: Array<{
    yMid: number;
    text: string;
    font: string;
    fill: string;
  }> = [
    // Row 1: Customer Name (top: 25.78%, h: 2.73% -> mid: 27.15%)
    { yMid: H * (0.2578 + 0.0273 / 2), text: customerName, font: `600 22px ${fontSans}`, fill: '#0f172a' },
    // Row 2: Mobile No. (top: 28.61%, h: 2.64% -> mid: 29.93%)
    { yMid: H * (0.2861 + 0.0264 / 2), text: customerPhone, font: `500 22px ${fontSans}`, fill: '#0f172a' },
    // Row 3: Email ID (top: 31.35%, h: 2.73% -> mid: 32.71%)
    { yMid: H * (0.3135 + 0.0273 / 2), text: customerEmail, font: `500 22px ${fontSans}`, fill: '#0f172a' },
    // Row 4: Town (top: 34.18%, h: 2.73% -> mid: 35.55%)
    { yMid: H * (0.3418 + 0.0273 / 2), text: town, font: `500 22px ${fontSans}`, fill: '#0f172a' },
    // Row 5: Consumer No. (top: 37.01%, h: 2.73% -> mid: 38.38%)
    { yMid: H * (0.3701 + 0.0273 / 2), text: consumerNumber, font: `600 22px ${fontSans}`, fill: '#0f172a' },
    // Row 6: Plant Size (top: 39.84%, h: 2.73% -> mid: 41.21%)
    { yMid: H * (0.3984 + 0.0273 / 2), text: plantSize, font: `bold 22px ${fontSans}`, fill: '#064e3b' },
    // Row 7: Structure Type (top: 42.68%, h: 2.73% -> mid: 44.04%)
    { yMid: H * (0.4268 + 0.0273 / 2), text: structureType, font: `500 22px ${fontSans}`, fill: '#0f172a' },
    // Row 8: Solar Type (top: 45.51%, h: 2.83% -> mid: 46.92%)
    { yMid: H * (0.4551 + 0.0283 / 2), text: solarType, font: `500 22px ${fontSans}`, fill: '#0f172a' },
    // Row 9: Phase (top: 48.44%, h: 2.73% -> mid: 49.80%)
    { yMid: H * (0.4844 + 0.0273 / 2), text: phase, font: `500 22px ${fontSans}`, fill: '#0f172a' },
  ];

  for (const r of customerRows) {
    ctx.font = r.font;
    ctx.fillStyle = r.fill;
    drawTruncatedText(ctx, r.text, custX, r.yMid, maxCustW);
  }

  // 3. Cost Details Table (3 rows)
  // Matching QuotationPDFDocument.tsx: left-[56.5%] w-[39.5%] px-2.5
  const costXLeft = W * 0.565 + 20; // Currency symbol left align
  const costXRight = W * (0.565 + 0.395) - 20; // Amount right align

  const costRows: Array<{
    yMid: number;
    currencySym: string;
    amountStr: string;
    fontLeft: string;
    fontRight: string;
    fillLeft: string;
    fillRight: string;
  }> = [
    // Row 1: Subtotal (top: 56.54%, h: 3.32% -> mid: 58.20%)
    {
      yMid: H * (0.5654 + 0.0332 / 2),
      currencySym: '',
      amountStr: formatCurrencyINR(subtotal).replace('₹', '').trim(),
      fontLeft: `600 22px ${fontSans}`,
      fontRight: `600 22px ${fontSans}`,
      fillLeft: '#475569',
      fillRight: '#0f172a',
    },
    // Row 2: EB Charge (top: 59.96%, h: 3.03% -> mid: 61.48%)
    {
      yMid: H * (0.5996 + 0.0303 / 2),
      currencySym: '',
      amountStr: ebCharge > 0 ? formatCurrencyINR(ebCharge).replace('₹', '').trim() : 'Included',
      fontLeft: `600 22px ${fontSans}`,
      fontRight: `500 22px ${fontSans}`,
      fillLeft: '#475569',
      fillRight: '#0f172a',
    },
    // Row 3: Grand Total (top: 63.09%, h: 3.71% -> mid: 64.95%)
    {
      yMid: H * (0.6309 + 0.0371 / 2),
      currencySym: '',
      amountStr: formatCurrencyINR(grandTotal).replace('₹', '').trim(),
      fontLeft: `bold 24px ${fontSans}`,
      fontRight: `bold 26px ${fontSans}`,
      fillLeft: '#1e293b',
      fillRight: '#020617',
    },
  ];

  for (const c of costRows) {
    if (c.currencySym) {
      ctx.textAlign = 'left';
      ctx.font = c.fontLeft;
      ctx.fillStyle = c.fillLeft;
      ctx.fillText(c.currencySym, costXLeft, c.yMid);
    }
    ctx.textAlign = 'right';
    ctx.font = c.fontRight;
    ctx.fillStyle = c.fillRight;
    ctx.fillText(c.amountStr, costXRight, c.yMid);
  }

  // 4. Subsidy & Net Cost Table (3 rows)
  const subsidyRows: Array<{
    yMid: number;
    currencySym: string;
    amountStr: string;
    fontLeft: string;
    fontRight: string;
    fillLeft: string;
    fillRight: string;
  }> = [
    // Row 1: National Subsidy (top: 71.88%, h: 3.32% -> mid: 73.54%)
    {
      yMid: H * (0.7188 + 0.0332 / 2),
      currencySym: '',
      amountStr: formatCurrencyINR(nationalSubsidy).replace('₹', '').trim(),
      fontLeft: `600 22px ${fontSans}`,
      fontRight: `600 22px ${fontSans}`,
      fillLeft: '#047857',
      fillRight: '#065f46',
    },
    // Row 2: State Subsidy (top: 75.29%, h: 3.12% -> mid: 76.85%)
    {
      yMid: H * (0.7529 + 0.0312 / 2),
      currencySym: '',
      amountStr: stateSubsidy > 0 ? formatCurrencyINR(stateSubsidy).replace('₹', '').trim() : '0.00',
      fontLeft: `600 22px ${fontSans}`,
      fontRight: `600 22px ${fontSans}`,
      fillLeft: '#047857',
      fillRight: '#065f46',
    },
    // Row 3: Net Cost Highlight Box (top: 78.52%, h: 4.30% -> mid: 80.67%)
    {
      yMid: H * (0.7852 + 0.0430 / 2),
      currencySym: '',
      amountStr: formatCurrencyINR(netCost).replace('₹', '').trim(),
      fontLeft: `900 28px ${fontSans}`,
      fontRight: `900 30px ${fontSans}`,
      fillLeft: '#020617',
      fillRight: '#020617',
    },
  ];

  for (const s of subsidyRows) {
    if (s.currencySym) {
      ctx.textAlign = 'left';
      ctx.font = s.fontLeft;
      ctx.fillStyle = s.fillLeft;
      ctx.fillText(s.currencySym, costXLeft, s.yMid);
    }
    ctx.textAlign = 'right';
    ctx.font = s.fontRight;
    ctx.fillStyle = s.fillRight;
    ctx.fillText(s.amountStr, costXRight, s.yMid);
  }

  // 5. Company Details (Bottom Right)
  const compX = W * 0.64;
  const maxCompW = W * 0.31;
  ctx.textAlign = 'left';

  // Crisp white backing
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(compX - 6, H * 0.880, maxCompW + 12, H * 0.082);

  // Address: top: 88.3%, h: 2.3%
  ctx.font = `600 18px ${fontSans}`;
  ctx.fillStyle = '#0f172a';
  drawTruncatedText(ctx, companyAddress, compX, H * (0.883 + 0.023 / 2), maxCompW);

  // Contact Person & Phone: top: 91.0%, h: 2.3%
  ctx.font = `bold 18px ${fontSans}`;
  ctx.fillStyle = '#0f172a';
  const contactLine = contactPerson ? `${contactPerson} (${contactDesignation}): ${contactPhone}` : contactPhone;
  drawTruncatedText(ctx, contactLine, compX, H * (0.910 + 0.023 / 2), maxCompW);

  // Email: top: 93.7%, h: 2.3%
  ctx.font = `500 18px ${fontSans}`;
  ctx.fillStyle = '#0f172a';
  drawTruncatedText(ctx, contactEmail, compX, H * (0.937 + 0.023 / 2), maxCompW);

  // Store Page 1 JPEG
  pagesData.push({
    width: W,
    height: H,
    jpegBytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.94)),
  });

  // ---------------------------------------------------------------------------
  // PAGE 2: WARRANTY — OFFICIAL TIER-1 POWER & SYSTEM PERFORMANCE GUARANTEE
  // ---------------------------------------------------------------------------
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img2, 0, 0, W, H);
  pagesData.push({
    width: W,
    height: H,
    jpegBytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)),
  });

  // ---------------------------------------------------------------------------
  // PAGE 3: PROPOSAL FOR SOLAR SYSTEM — EQUIPMENT BOM SPECIFICATION TABLE
  // ---------------------------------------------------------------------------
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img3, 0, 0, W, H);

  // Dynamic Plant Capacity in Header Banner (Centered seamlessly inside banner gap)
  const cleanCapacity = plantSize.toUpperCase().includes('KW') ? plantSize : `${plantSize} kW`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 28px ${fontSans}`;
  ctx.fillStyle = '#FFE600'; // Amber-gold
  ctx.fillText(cleanCapacity, W * 0.628, H * (0.1133 + 0.0264 / 2));

  // Dynamic Quantity Overlays (All 10 rows with 100% identical Open Sans font, size, weight, and center alignment)
  // Master template page3.jpg pre-prints official product names, specifications, brand logos, and photos.
  // We strictly overlay dynamic quantities in Column 5 (QTY) without obscuring the artwork.
  ctx.font = `bold 22px ${fontSans}`;
  ctx.fillStyle = '#0f172a';
  const qtyColX = W * 0.926; // Center of QTY column (87.83% + 9.53%/2)

  const qtyPdfItems = [
    { yMid: H * (0.2021 + 0.0762 / 2), text: `${modulesQty} Nos` },
    { yMid: H * (0.2812 + 0.0654 / 2), text: `${inverterQty} Nos` },
    { yMid: H * (0.3506 + 0.0732 / 2), text: '1 No' },
    { yMid: H * (0.4268 + 0.0742 / 2), text: '1 No' },
    { yMid: H * (0.5039 + 0.0732 / 2), text: '1 No' },
    { yMid: H * (0.5811 + 0.0498 / 2), text: 'As Req' },
    { yMid: H * (0.6348 + 0.0625 / 2), text: cleanCapacity },
    { yMid: H * (0.7012 + 0.0488 / 2), text: 'As Req' },
    { yMid: H * (0.7539 + 0.0488 / 2), text: 'As Req' },
    { yMid: H * (0.8066 + 0.0479 / 2), text: '3 Nos' },
  ];

  for (const q of qtyPdfItems) {
    ctx.fillText(q.text, qtyColX, q.yMid);
  }

  pagesData.push({
    width: W,
    height: H,
    jpegBytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)),
  });

  // ---------------------------------------------------------------------------
  // PAGE 4: PAYMENT TERMS & 14 COMMERCIAL TERMS & CONDITIONS
  // ---------------------------------------------------------------------------
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img4, 0, 0, W, H);
  pagesData.push({
    width: W,
    height: H,
    jpegBytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)),
  });

  // ---------------------------------------------------------------------------
  // PAGE 5: BANK DETAILS, EXECUTIVE AUTHORIZATIONS & UPI QR CODE
  // ---------------------------------------------------------------------------
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img5, 0, 0, W, H);

  // When default Coimbatore is selected and unmodified, DO NOT draw white rectangles over the template.
  // The template page5.jpg already has crisp pre-printed Coimbatore bank details, Balravi & K Jeyanthi contacts, and QR code.
  if (!isDefaultCoimbatore) {
    // Only overlay bank details if they were modified from default
    if (bankAccountNumber !== '1748010000000750' || bankIfscCode !== 'KVBL0001748' || bankName !== 'KARUR VYSYA BANK') {
      const bankX = W * 0.365;
      const bankMaxW = W * 0.58;
      const bankRowBgX = W * 0.355;
      const bankRowBgW = W * 0.60;

      const bankRows: Array<{ yTop: number; h: number; value: string }> = [
        { yTop: H * 0.285, h: H * 0.042, value: bankAccountName },
        { yTop: H * 0.329, h: H * 0.042, value: bankAccountNumber },
        { yTop: H * 0.373, h: H * 0.042, value: bankIfscCode },
        { yTop: H * 0.417, h: H * 0.042, value: bankName },
        { yTop: H * 0.461, h: H * 0.044, value: bankBranch },
      ];

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 24px ${fontSans}`;
      ctx.fillStyle = '#002244';

      for (const b of bankRows) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bankRowBgX, b.yTop, bankRowBgW, b.h);
        ctx.fillStyle = '#002244';
        drawTruncatedText(ctx, b.value, bankX, b.yTop + b.h / 2, bankMaxW);
      }
    }

    // Dynamic Contact No (Line 1: phone, Line 2: secondaryPhone)
    // Row 1 aligned with Phone Icon 1
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.118, H * 0.573, W * 0.330, H * 0.025);
    ctx.fillStyle = '#002244';
    ctx.font = `bold 22px ${fontSans}`;
    ctx.textBaseline = 'middle';
    drawTruncatedText(ctx, contactPhone, W * 0.120, H * (0.573 + 0.025 / 2), W * 0.32);

    // Row 2 aligned with Phone Icon 2
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.118, H * 0.605, W * 0.330, H * 0.025);
    ctx.fillStyle = '#002244';
    ctx.font = `bold 22px ${fontSans}`;
    const subPhone = secondaryPhone || '7010024251';
    drawTruncatedText(ctx, subPhone, W * 0.120, H * (0.605 + 0.025 / 2), W * 0.32);

    // Dynamic Mail ID Box (Mask email text area only, preserving pre-printed green header & envelope icon)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W * 0.112, H * 0.688, W * 0.335, H * 0.028);
    ctx.fillStyle = '#002244';
    ctx.font = `bold 19px ${fontSans}`;
    ctx.textBaseline = 'middle';
    drawTruncatedText(ctx, contactEmail, W * 0.114, H * (0.688 + 0.028 / 2), W * 0.33);

    // Dynamic Approved By Box if not default Balravi
    if (approvedBy && approvedBy.toUpperCase() !== 'BALRAVI') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W * 0.548, H * 0.571, W * 0.200, H * 0.026);
      ctx.fillStyle = '#002244';
      ctx.font = `bold 22px ${fontSans}`;
      ctx.textBaseline = 'middle';
      drawTruncatedText(ctx, approvedBy, W * 0.550, H * (0.571 + 0.026 / 2), W * 0.190);
    }

    // Dynamic Managing Director if not default K Jeyanthi
    if (managingDirector && managingDirector.toUpperCase() !== 'K JEYANTHI') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W * 0.548, H * 0.648, W * 0.200, H * 0.026);
      ctx.fillStyle = '#002244';
      ctx.font = `bold 22px ${fontSans}`;
      ctx.textBaseline = 'middle';
      drawTruncatedText(ctx, managingDirector, W * 0.550, H * (0.648 + 0.026 / 2), W * 0.190);
    }

    // Dynamic MD Contact Number if not default 7010128898
    const normMdPhone = (managingDirectorPhone || '').replace(/\D/g, '');
    if (normMdPhone && normMdPhone !== '7010128898') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W * 0.548, H * 0.685, W * 0.200, H * 0.026);
      ctx.fillStyle = '#002244';
      ctx.font = `bold 20px ${fontSans}`;
      ctx.textBaseline = 'middle';
      drawTruncatedText(ctx, managingDirectorPhone, W * 0.550, H * (0.685 + 0.026 / 2), W * 0.190);
    }

    // Dynamic Location Pill - Line 1 (only if company name changed from default VIDEEP SOLAR SYSTEMS)
    if (companyName && companyName.toUpperCase() !== 'VIDEEP SOLAR SYSTEMS') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W * 0.138, H * 0.760, W * 0.210, H * 0.020);
      ctx.fillStyle = '#002244';
      ctx.font = `bold 19px ${fontSans}`;
      ctx.textBaseline = 'middle';
      drawTruncatedText(ctx, companyName, W * 0.140, H * (0.760 + 0.020 / 2), W * 0.20);
    }

    // Dynamic Location Pill (Mask Line 2 only with #ffffff, keeping Line 1 VIDEEP SOLAR SYSTEMS & pin icon)
    if (quotationLocation.toUpperCase() !== 'COIMBATORE') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W * 0.138, H * 0.780, W * 0.210, H * 0.020);
      ctx.fillStyle = '#002244';
      ctx.font = `900 22px ${fontSans}`;
      ctx.textBaseline = 'middle';
      drawTruncatedText(ctx, quotationLocation.toUpperCase(), W * 0.140, H * (0.780 + 0.020 / 2), W * 0.20);
    }

    // Dynamic GST Pill (Mask Line 2 only if GSTIN changed from default 33AWHPJ4746N1Z6)
    const normGstin = (companyGstin || '').replace(/\s+/g, '').toUpperCase();
    if (normGstin && normGstin !== '33AWHPJ4746N1Z6') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W * 0.645, H * 0.780, W * 0.220, H * 0.020);
      ctx.fillStyle = '#002244';
      ctx.font = `900 21px ${fontSans}`;
      ctx.textBaseline = 'middle';
      drawTruncatedText(ctx, normGstin, W * 0.648, H * (0.780 + 0.020 / 2), W * 0.21);
    }
  }

  pagesData.push({
    width: W,
    height: H,
    jpegBytes: dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.92)),
  });

  // Build the binary PDF containing all 5 pages
  const pdfBytes = buildPdfFromJpegs(pagesData);
  return new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
}

/**
 * Generates and triggers direct browser download of the quotation PDF
 * with dynamic filename (e.g. Videep_Solar_Quotation_QT-2024-TEST01.pdf).
 */
export async function downloadQuotationPDF(
  quotation: Quotation,
  template?: QuotationTemplate | null
): Promise<void> {
  const blob = await generateQuotationPDF(quotation, template);
  const fileName = getQuotationPdfFileName(quotation.quotationNumber);

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 1000);
}
