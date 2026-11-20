import { Quotation } from '../types';
import { doc, updateDoc } from 'firebase/firestore';
import { db, storage } from '../config/firebase';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';

// Safe dynamic helper for node modules in offline test suites without leaking into Metro bundler
function getNodeModule(modName: string): any {
  try {
    const dynamicRequire = typeof module !== 'undefined' && (module as any).require ? (module as any).require.bind(module) : (globalThis as any).require;
    return dynamicRequire ? dynamicRequire(modName) : null;
  } catch {
    return null;
  }
}

// Safe dynamic loader for native Expo modules with robust Node.js test runner fallbacks
let FileSystem: any;
let Sharing: any;

try {
  FileSystem = require('expo-file-system/legacy');
} catch {
  FileSystem = {
    documentDirectory: '/tmp/videep-solar-quotations/',
    EncodingType: { Base64: 'base64' },
    writeAsStringAsync: async (uri: string, content: string) => {
      try {
        const fs = getNodeModule('fs');
        const path = getNodeModule('path');
        if (fs && path) {
          const dir = path.dirname(uri);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(uri, Buffer.from(content, 'base64'));
        }
      } catch {}
    },
    readAsStringAsync: async (uri: string) => {
      const fs = getNodeModule('fs');
      return fs ? fs.readFileSync(uri).toString('base64') : '';
    },
  };
}

try {
  Sharing = require('expo-sharing');
} catch {
  Sharing = {
    isAvailableAsync: async () => true,
    shareAsync: async () => {},
  };
}

export interface GeneratePdfResult {
  pdfBytes: Uint8Array;
  base64: string;
  localUri: string;
  fileName: string;
}

/**
 * Returns dynamic standard filename for quotation PDF:
 * e.g., Videep_Solar_Quotation_QT-2026-0001.pdf
 */
export function getQuotationPdfFileName(quotationNumber?: string, version: number = 1): string {
  const safeRef = (quotationNumber || 'QT').replace(/[^a-zA-Z0-9_-]/g, '_');
  const vTag = version > 1 ? `_v${version}` : '';
  return `Videep_Solar_Quotation_${safeRef}${vTag}.pdf`;
}

/**
 * Currency formatter for Indian Rupees
 */
export function formatINR(val?: number): string {
  if (val === undefined || val === null || isNaN(val)) return '0.00';
  return Number(val).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

/**
 * Compiles 5 JPEG images and vector text overlay streams into an ISO-compliant PDF 1.4 binary.
 * Matches desktop quotationPdfService.ts exactly.
 */
export function buildPdfFromJpegs(
  pages: Array<{ 
    width: number; 
    height: number; 
    jpegBytes: Uint8Array;
    textStream?: string;
  }>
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
    textStream?: string;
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
      textStream: pages[i].textStream,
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

    // 2. Content Stream (A4 size: 595.28 x 841.89 points)
    let contentStream = `q\n595.28 0 0 841.89 0 0 cm\n/Im1 Do\nQ\n`;
    if (p.textStream) {
      contentStream += p.textStream;
    }

    xref[p.contentId] = byteOffset;
    writeAscii(
      `${p.contentId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`
    );

    // 3. Page Object
    xref[p.pageId] = byteOffset;
    writeAscii(
      `${p.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im1 ${p.imgId} 0 R >> /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> >> >> /Contents ${p.contentId} 0 R >>\nendobj\n`
    );
  }

  // Cross-reference table
  const startXref = byteOffset;
  writeAscii(`xref\n0 ${currentId}\n0000000000 65535 f \n`);
  for (let id = 1; id < currentId; id++) {
    const offsetStr = String(xref[id]).padStart(10, '0');
    writeAscii(`${offsetStr} 00000 n \n`);
  }
  writeAscii(`trailer\n<< /Size ${currentId} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`);

  // Concatenate parts into final binary
  const totalLen = parts.reduce((acc, p) => acc + p.length, 0);
  const finalPdf = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of parts) {
    finalPdf.set(p, offset);
    offset += p.length;
  }

  return finalPdf;
}

/**
 * Escapes strings for PDF text objects
 */
function escapePdfText(str?: string): string {
  if (!str) return '';
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Builds vector text stream for Page 1 overlays:
 * Matches desktop canvas coordinates converted to PDF points (A4 595.28 x 841.89 pt).
 */
function buildPage1TextStream(quotation: Quotation): string {
  let stream = 'BT\n';

  // 1. Quotation Reference Badge (Top Right)
  const refText = `REF: ${quotation.quotationNumber || 'QT'}${quotation.version && quotation.version > 1 ? ` (v${quotation.version})` : ''}`;
  stream += `/F2 9 Tf\n0.06 0.09 0.16 rg\n1 0 0 1 430 812 Tm\n(${escapePdfText(refText)}) Tj\n`;

  // 2. Customer Details Table (9 Rows)
  // Left X: ~275 pt
  const custX = 275;
  const customerFields: Array<{ y: number; text: string; isBold?: boolean; isEmerald?: boolean }> = [
    { y: 615, text: quotation.customerName || 'Customer', isBold: true },
    { y: 590, text: quotation.customerPhone || 'N/A' },
    { y: 566, text: quotation.customerEmail || '—' },
    { y: 542, text: quotation.town || quotation.customerAddress || 'Coimbatore, Tamil Nadu' },
    { y: 518, text: quotation.consumerNumber || '095780101519', isBold: true },
    { y: 494, text: quotation.plantSize || '4.3 kW', isBold: true, isEmerald: true },
    { y: 470, text: quotation.structureType || 'GI Mounting Structure' },
    { y: 446, text: quotation.solarType || 'On-Grid Subsidy Solar Power Plant' },
    { y: 422, text: quotation.phase || '3 Phase, 10 KW' },
  ];

  for (const f of customerFields) {
    const font = f.isBold ? '/F2 9.5 Tf\n' : '/F1 9 Tf\n';
    const color = f.isEmerald ? '0.02 0.31 0.23 rg\n' : '0.06 0.09 0.16 rg\n';
    stream += `${font}${color}1 0 0 1 ${custX} ${f.y} Tm\n(${escapePdfText(f.text)}) Tj\n`;
  }

  // 3. Cost Details Table (3 Rows)
  const subtotal = quotation.subtotal || quotation.taxableAmount || (quotation.grandTotal ? Math.round(quotation.grandTotal / 1.138) : 0);
  const ebCharge = quotation.ebCharge || 0;
  const grandTotal = quotation.grandTotal || 0;

  const costXRight = 550;
  stream += `/F2 9.5 Tf\n0.06 0.09 0.16 rg\n`;
  stream += `1 0 0 1 ${costXRight - 70} 352 Tm\n(${escapePdfText(formatINR(subtotal))}) Tj\n`;

  stream += `/F1 9 Tf\n0.06 0.09 0.16 rg\n`;
  stream += `1 0 0 1 ${costXRight - 70} 326 Tm\n(${escapePdfText(ebCharge > 0 ? formatINR(ebCharge) : 'Included')}) Tj\n`;

  stream += `/F2 11 Tf\n0.01 0.02 0.09 rg\n`;
  stream += `1 0 0 1 ${costXRight - 80} 296 Tm\n(${escapePdfText(formatINR(grandTotal))}) Tj\n`;

  // 4. Subsidy & Net Cost Table (3 Rows)
  const nationalSubsidy = quotation.nationalSubsidy !== undefined ? quotation.nationalSubsidy : 78000;
  const stateSubsidy = quotation.stateSubsidy !== undefined ? quotation.stateSubsidy : 22000;
  const netCost = quotation.netCost !== undefined ? quotation.netCost : Math.max(0, grandTotal - (nationalSubsidy + stateSubsidy));

  stream += `/F2 9.5 Tf\n0.02 0.37 0.27 rg\n`;
  stream += `1 0 0 1 ${costXRight - 70} 224 Tm\n(${escapePdfText(formatINR(nationalSubsidy))}) Tj\n`;

  stream += `/F2 9.5 Tf\n0.02 0.37 0.27 rg\n`;
  stream += `1 0 0 1 ${costXRight - 70} 196 Tm\n(${escapePdfText(stateSubsidy > 0 ? formatINR(stateSubsidy) : '0.00')}) Tj\n`;

  // Net Cost Large Highlight Box
  stream += `/F2 13 Tf\n0.01 0.02 0.09 rg\n`;
  stream += `1 0 0 1 ${costXRight - 90} 162 Tm\n(${escapePdfText(formatINR(netCost))}) Tj\n`;

  // 5. Company Details Strip (Bottom Right)
  const quotationLocation = quotation.quotationLocation || 'COIMBATORE';
  const companyAddress = quotation.companyAddress || `VIDEEP SOLAR SYSTEMS, ${quotationLocation}, TAMIL NADU`;
  const contactPerson = quotation.contactPerson || 'BALRAVI';
  const contactDesignation = quotation.contactDesignation || 'Operations Head';
  const contactPhone = quotation.contactPhone || '99244010555';
  const contactEmail = quotation.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM';

  const compX = 385;
  // White mask to cover default template text cleanly
  stream += 'ET\nq\n1 1 1 rg\n380 45 200 65 re f\nQ\nBT\n';
  stream += `/F2 8 Tf\n0.06 0.09 0.16 rg\n1 0 0 1 ${compX} 98 Tm\n(${escapePdfText(companyAddress)}) Tj\n`;
  const contactLine = contactPerson ? `${contactPerson} (${contactDesignation}): ${contactPhone}` : contactPhone;
  stream += `1 0 0 1 ${compX} 76 Tm\n(${escapePdfText(contactLine)}) Tj\n`;
  stream += `/F1 8 Tf\n1 0 0 1 ${compX} 54 Tm\n(${escapePdfText(contactEmail)}) Tj\n`;

  stream += 'ET\n';
  return stream;
}

/**
 * Builds vector text and graphic mask stream for Page 3 overlays (BOM Specifications)
 */
function buildPage3TextStream(quotation: Quotation): string {
  const plantSize = quotation.plantSize || (quotation.proposedCapacityKw ? `${quotation.proposedCapacityKw} kW` : '5 kW');
  const cleanCapacity = plantSize.toUpperCase().includes('KW') ? plantSize : `${plantSize} kW`;

  // Quantities Column
  const moduleItem = quotation.items?.find((it) =>
    it.productName?.toLowerCase().includes('module') || it.productName?.toLowerCase().includes('panel')
  );
  const modulesQty = quotation.page3ProductDetails?.solarModules?.quantity ?? (moduleItem?.quantity || 7);

  const inverterItem = quotation.items?.find((it) =>
    it.productName?.toLowerCase().includes('inverter')
  );
  const inverterQty = quotation.page3ProductDetails?.solarInverter?.quantity ?? (inverterItem?.quantity || 1);

  let stream = '';

  // 1. Text stream
  stream += 'BT\n';

  // Header Capacity Badge (amber / gold #FFE600, centered inside banner gap at x = 374 pt, y = 735 pt)
  const approxCapW = cleanCapacity.length * 7;
  const capX = Math.round(374 - approxCapW / 2);
  stream += `/F2 14 Tf\n1.0 0.90 0.0 rg\n1 0 0 1 ${capX} 735 Tm\n(${escapePdfText(cleanCapacity)}) Tj\n`;

  // Quantities Column (All 10 rows centered at X = 551 pt, vertically centered per row in A4 coordinates)
  // Master template page3.jpg pre-prints official product names, specifications, brand logos, and photos.
  stream += `/F2 11 Tf\n0.06 0.09 0.16 rg\n`;
  
  const q = quotation.page3ProductDetails?.quantities;
  const qtyItems = [
    { y: 841.89 * (1 - (0.2021 + 0.0762 / 2)), text: q?.solarModules || `${modulesQty} Nos` },
    { y: 841.89 * (1 - (0.2812 + 0.0654 / 2)), text: q?.solarInverter || `${inverterQty} Nos` },
    { y: 841.89 * (1 - (0.3506 + 0.0732 / 2)), text: q?.acdb || '1 No' },
    { y: 841.89 * (1 - (0.4268 + 0.0742 / 2)), text: q?.dcdb || '1 No' },
    { y: 841.89 * (1 - (0.5039 + 0.0732 / 2)), text: q?.lightningArrester || '1 No' },
    { y: 841.89 * (1 - (0.5811 + 0.0498 / 2)), text: q?.cables || 'As Req' },
    { y: 841.89 * (1 - (0.6348 + 0.0625 / 2)), text: q?.mountingStructure || cleanCapacity },
    { y: 841.89 * (1 - (0.7012 + 0.0488 / 2)), text: q?.mc4Connectors || 'As Req' },
    { y: 841.89 * (1 - (0.7539 + 0.0488 / 2)), text: q?.accessories || 'As Req' },
    { y: 841.89 * (1 - (0.8066 + 0.0479 / 2)), text: q?.earthing || '3 Nos' },
  ];

  for (const item of qtyItems) {
    const approxW = item.text.length * 6;
    const xPos = Math.round(551 - approxW / 2);
    stream += `1 0 0 1 ${xPos} ${Math.round(item.y - 4)} Tm\n(${escapePdfText(item.text)}) Tj\n`;
  }

  stream += 'ET\n';
  return stream;
}

/**
 * Builds vector text and graphic mask stream for Page 5 overlays (Bank Details, Signatures & UPI)
 */
function buildPage5TextStream(quotation: Quotation): string {
  const quotationLocation = quotation.quotationLocation || 'COIMBATORE';
  const companyName = quotation.companyName || 'VIDEEP SOLAR SYSTEMS';
  const companyGstin = quotation.companyGstin || '33AWHPJ4746N1Z6';
  const contactPerson = quotation.contactPerson || 'BALRAVI';
  const contactDesignation = quotation.contactDesignation || 'Operations Head';
  const contactPhone = quotation.contactPhone || '99244010555';
  const secondaryPhone = quotation.secondaryPhone || '7010024251';
  const contactEmail = quotation.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM';
  const approvedBy = quotation.approvedBy || '';
  const managingDirector = quotation.managingDirector || '';
  const managingDirectorPhone = quotation.managingDirectorPhone || '';

  const bankAccountName = quotation.bankAccountName || 'VIDEEP SOLAR SYSTEMS';
  const bankAccountNumber = quotation.bankAccountNumber || '1748010000000750';
  const bankName = quotation.bankName || 'KARUR VYSYA BANK';
  const bankIfscCode = quotation.bankIfscCode || 'KVBL0001748';
  const bankBranch = quotation.bankBranch || 'SARAVANAMPATTI, COIMBATORE';

  const normPhone = (contactPhone || '').replace(/\D/g, '');
  const isCoimbatorePhone = !normPhone || normPhone.endsWith('99244010555') || normPhone === '99244010555';
  const normGstin = (companyGstin || '').replace(/\s+/g, '').toUpperCase();
  const isDefaultGstin = !normGstin || normGstin === '33AWHPJ4746N1Z6';

  const isDefaultCoimbatore = (quotationLocation.toUpperCase() === 'COIMBATORE') &&
    bankAccountNumber === '1748010000000750' &&
    bankIfscCode === 'KVBL0001748' &&
    bankName === 'KARUR VYSYA BANK' &&
    isDefaultGstin &&
    isCoimbatorePhone;

  // When default Coimbatore is selected and unmodified, DO NOT draw white boxes over the template.
  // The template page5.jpg already has crisp pre-printed Coimbatore bank details, Balravi & K Jeyanthi contacts, and QR code.
  if (isDefaultCoimbatore) {
    return '';
  }

  let stream = '';

  // 1. Draw graphic masks (pure white #ffffff = 1 1 1 rg)
  stream += 'q\n';
  stream += '1 1 1 rg\n';

  // Bank Details value column masks (only if changed from default)
  const bankChanged = bankAccountNumber !== '1748010000000750' || bankIfscCode !== 'KVBL0001748' || bankName !== 'KARUR VYSYA BANK';
  if (bankChanged) {
    stream += '214 566 352 35 re f\n';
    stream += '214 529 352 35 re f\n';
    stream += '214 492 352 35 re f\n';
    stream += '214 455 352 35 re f\n';
    stream += '214 416 352 37 re f\n';
  }

  // White masks for Contact Phone 1 & Phone 2 (preserving pre-printed green phone icons)
  stream += '80 411 225 26 re f\n';
  stream += '80 378 225 26 re f\n';

  // White mask for Mail box (preserving pre-printed green header & envelope icon)
  stream += '76 291 229 28 re f\n';

  // White mask for Approved By (if not default Balravi)
  if (approvedBy && approvedBy.toUpperCase() !== 'BALRAVI') {
    stream += '374 413 136 26 re f\n';
  }

  // White mask for Managing Director (if not default K Jeyanthi)
  if (managingDirector && managingDirector.toUpperCase() !== 'K JEYANTHI') {
    stream += '374 334 136 26 re f\n';
  }

  // White mask for MD Phone (if not default 7010128898)
  const normMd = (managingDirectorPhone || '').replace(/\D/g, '');
  if (normMd && normMd !== '7010128898') {
    stream += '374 296 136 26 re f\n';
  }

  // White mask for Location Pill Line 1 (only if company name changed)
  if (companyName && companyName.toUpperCase() !== 'VIDEEP SOLAR SYSTEMS') {
    stream += '94 225 144 20 re f\n';
  }

  // White mask for Location Pill Line 2 only (COIMBATORE -> {LOCATION})
  if (quotationLocation.toUpperCase() !== 'COIMBATORE') {
    stream += '94 205 144 20 re f\n';
  }

  // White mask for GST Pill Line 2 only (if GSTIN changed from default 33AWHPJ4746N1Z6)
  if (!isDefaultGstin) {
    stream += '440 205 150 20 re f\n';
  }

  stream += 'Q\n';

  // 2. Vector Text Overlays
  stream += 'BT\n';

  // Bank Details Values (Dark Navy #002244 = 0.0 0.133 0.267 rg)
  if (bankChanged) {
    stream += `/F2 10.5 Tf\n0.0 0.133 0.267 rg\n`;
    stream += `1 0 0 1 220 581 Tm\n(${escapePdfText(bankAccountName)}) Tj\n`;
    stream += `1 0 0 1 220 544 Tm\n(${escapePdfText(bankAccountNumber)}) Tj\n`;
    stream += `1 0 0 1 220 507 Tm\n(${escapePdfText(bankIfscCode)}) Tj\n`;
    stream += `1 0 0 1 220 470 Tm\n(${escapePdfText(bankName)}) Tj\n`;
    stream += `/F2 9.5 Tf\n`;
    stream += `1 0 0 1 220 432 Tm\n(${escapePdfText(bankBranch)}) Tj\n`;
  }

  // Contact Phone 1 & Phone 2
  stream += `/F2 10.5 Tf\n0.0 0.133 0.267 rg\n`;
  stream += `1 0 0 1 82 418 Tm\n(${escapePdfText(contactPhone)}) Tj\n`;
  stream += `1 0 0 1 82 385 Tm\n(${escapePdfText(secondaryPhone || '7010024251')}) Tj\n`;

  // Mail Box
  stream += `/F2 9.5 Tf\n0.0 0.133 0.267 rg\n`;
  stream += `1 0 0 1 78 299 Tm\n(${escapePdfText(contactEmail)}) Tj\n`;

  // Approved By
  if (approvedBy && approvedBy.toUpperCase() !== 'BALRAVI') {
    stream += `/F2 10.5 Tf\n0.0 0.133 0.267 rg\n`;
    stream += `1 0 0 1 376 420 Tm\n(${escapePdfText(approvedBy)}) Tj\n`;
  }

  // Managing Director
  if (managingDirector && managingDirector.toUpperCase() !== 'K JEYANTHI') {
    stream += `/F2 10.5 Tf\n0.0 0.133 0.267 rg\n`;
    stream += `1 0 0 1 376 341 Tm\n(${escapePdfText(managingDirector)}) Tj\n`;
  }

  // MD Phone
  if (normMd && normMd !== '7010128898') {
    stream += `/F2 9.5 Tf\n0.0 0.133 0.267 rg\n`;
    stream += `1 0 0 1 376 303 Tm\n(${escapePdfText(managingDirectorPhone)}) Tj\n`;
  }

  // Location Pill Line 1 (only if company name changed)
  if (companyName && companyName.toUpperCase() !== 'VIDEEP SOLAR SYSTEMS') {
    stream += `/F2 9.5 Tf\n0.0 0.133 0.267 rg\n`;
    stream += `1 0 0 1 95 230 Tm\n(${escapePdfText(companyName)}) Tj\n`;
  }

  // Location Pill Line 2
  if (quotationLocation.toUpperCase() !== 'COIMBATORE') {
    stream += `/F2 10 Tf\n0.0 0.133 0.267 rg\n`;
    stream += `1 0 0 1 95 210 Tm\n(${escapePdfText(quotationLocation.toUpperCase())}) Tj\n`;
  }

  // GST Pill Line 2
  if (!isDefaultGstin) {
    stream += `/F2 10 Tf\n0.0 0.133 0.267 rg\n`;
    stream += `1 0 0 1 442 210 Tm\n(${escapePdfText(normGstin)}) Tj\n`;
  }

  stream += 'ET\n';
  return stream;
}

/**
 * Converts a Uint8Array into a Base64 string safely
 */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  // Use global btoa or buffer
  if (typeof btoa !== 'undefined') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

/**
 * Loads the official 5-page template JPEG backgrounds into base64 format.
 * Works seamlessly in both React Native (via expo-asset / expo-file-system)
 * and in Node.js test environments (via fs).
 */
export async function getTemplateAssetsBase64(): Promise<{ [pageKey: string]: string }> {
  // 1. Node.js / tsx testing environment check
  if (typeof process !== 'undefined' && process.versions?.node) {
    try {
      const fs = getNodeModule('fs');
      const path = getNodeModule('path');
      if (fs && path) {
        const assetsDir = path.resolve(__dirname, '../../assets/quotation-template');
        if (fs.existsSync(assetsDir)) {
          return {
            page1: fs.readFileSync(path.join(assetsDir, 'page1.jpg')).toString('base64'),
            page2: fs.readFileSync(path.join(assetsDir, 'page2.jpg')).toString('base64'),
            page3: fs.readFileSync(path.join(assetsDir, 'page3.jpg')).toString('base64'),
            page4: fs.readFileSync(path.join(assetsDir, 'page4.jpg')).toString('base64'),
            page5: fs.readFileSync(path.join(assetsDir, 'page5.jpg')).toString('base64'),
          };
        }
      }
    } catch {}
  }

  // 2. Mobile Expo / React Native environment
  try {
    const { Asset } = require('expo-asset');
    const pageAssets = await Asset.loadAsync([
      require('../../assets/quotation-template/page1.jpg'),
      require('../../assets/quotation-template/page2.jpg'),
      require('../../assets/quotation-template/page3.jpg'),
      require('../../assets/quotation-template/page4.jpg'),
      require('../../assets/quotation-template/page5.jpg'),
    ]);

    const results: { [key: string]: string } = {};
    const keys = ['page1', 'page2', 'page3', 'page4', 'page5'];
    for (let i = 0; i < pageAssets.length; i++) {
      const a = pageAssets[i];
      const uri = a.localUri || a.uri;
      if (uri) {
        const b64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        results[keys[i]] = b64;
      }
    }
    return results;
  } catch (err) {
    console.warn('Failed to load bundled template assets in expo-asset:', err);
    return {};
  }
}

export const quotationPdfService = {
  /**
   * Generates the authoritative 5-page PDF document
   */
  async generateFivePageQuotationPdf(
    quotation: Quotation,
    assetsBase64?: { [pageKey: string]: string }
  ): Promise<GeneratePdfResult> {
    const pagesData: Array<{ width: number; height: number; jpegBytes: Uint8Array; textStream?: string }> = [];

    // Auto-load bundled assets if not provided
    let loadedAssets = assetsBase64;
    if (!loadedAssets || Object.keys(loadedAssets).length === 0) {
      loadedAssets = await getTemplateAssetsBase64();
    }

    // Base64 helper
    function base64ToUint8(b64: string): Uint8Array {
      const clean = b64.replace(/^data:image\/[a-z]+;base64,/, '');
      const binary = typeof atob !== 'undefined' ? atob(clean) : Buffer.from(clean, 'base64').toString('binary');
      const arr = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        arr[i] = binary.charCodeAt(i);
      }
      return arr;
    }

    // 1. Page 1 (with dynamic text overlays)
    if (loadedAssets.page1) {
      pagesData.push({
        width: 682,
        height: 1024,
        jpegBytes: base64ToUint8(loadedAssets.page1),
        textStream: buildPage1TextStream(quotation),
      });
    }

    // 2. Page 2 (Warranty Guarantee)
    if (loadedAssets.page2) {
      pagesData.push({
        width: 682,
        height: 1024,
        jpegBytes: base64ToUint8(loadedAssets.page2),
      });
    }

    // 3. Page 3 (BOM Specifications with overlays)
    if (loadedAssets.page3) {
      pagesData.push({
        width: 682,
        height: 1024,
        jpegBytes: base64ToUint8(loadedAssets.page3),
        textStream: buildPage3TextStream(quotation),
      });
    }

    // 4. Page 4 (Commercial Terms & Payment Milestones)
    if (loadedAssets.page4) {
      pagesData.push({
        width: 682,
        height: 1024,
        jpegBytes: base64ToUint8(loadedAssets.page4),
      });
    }

    // 5. Page 5 (Bank Details & UPI QR Code)
    if (loadedAssets.page5) {
      pagesData.push({
        width: 682,
        height: 1024,
        jpegBytes: base64ToUint8(loadedAssets.page5),
        textStream: buildPage5TextStream(quotation),
      });
    }

    const pdfBytes = buildPdfFromJpegs(pagesData);
    const base64 = bytesToBase64(pdfBytes);
    const fileName = getQuotationPdfFileName(quotation.quotationNumber, quotation.version || 1);
    const localUri = `${FileSystem.documentDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(localUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return {
      pdfBytes,
      base64,
      localUri,
      fileName,
    };
  },

  /**
   * Shares the generated PDF file using the native device share sheet.
   * Strictly enforces Admin approval before sharing.
   */
  async shareQuotationPdf(
    localUri: string,
    quoteOrNumber?: Quotation | { quotationNumber?: string; status?: string } | string
  ): Promise<void> {
    if (typeof quoteOrNumber === 'object' && quoteOrNumber !== null) {
      if (quoteOrNumber.status && quoteOrNumber.status !== 'APPROVED' && quoteOrNumber.status !== 'ACCEPTED') {
        throw new Error(
          `Proposal Locked: Quotation ${quoteOrNumber.quotationNumber || 'QT'} is in status '${quoteOrNumber.status}'. Admin approval is strictly required before sharing proposal with client.`
        );
      }
    }

    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      throw new Error('Native sharing is not supported on this platform.');
    }

    const quoteNo = typeof quoteOrNumber === 'string' ? quoteOrNumber : quoteOrNumber?.quotationNumber || 'QT';

    await Sharing.shareAsync(localUri, {
      mimeType: 'application/pdf',
      dialogTitle: `Share Videep Solar Quotation #${quoteNo}`,
      UTI: 'com.adobe.pdf',
    });
  },

  /**
   * Uploads PDF file to Firebase Storage and links to Firestore quotation
   */
  async uploadPdfToStorage(
    quotation: Quotation,
    localUri: string,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<string> {
    const { ref, uploadBytesResumable, getDownloadURL } = require('firebase/storage');
    const version = quotation.version || 1;
    const fileName = getQuotationPdfFileName(quotation.quotationNumber, version);
    const storagePath = `organizations/${organizationId}/quotations/${quotation.id}/${fileName}`;
    const storageRef = ref(storage, storagePath);

    // Read file as base64 and convert to blob
    const base64 = await FileSystem.readAsStringAsync(localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const binary = typeof atob !== 'undefined' ? atob(base64) : Buffer.from(base64, 'base64').toString('binary');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const snapshot = await uploadBytesResumable(storageRef, bytes, {
      contentType: 'application/pdf',
    });

    const downloadUrl = await getDownloadURL(snapshot.ref);

    // Update Firestore record
    const quoteRef = doc(db, 'quotations', quotation.id);
    await updateDoc(quoteRef, {
      pdfStorageUrl: downloadUrl,
      updatedAt: new Date().toISOString(),
    });

    return downloadUrl;
  },
};
