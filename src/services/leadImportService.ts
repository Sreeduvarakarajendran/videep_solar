import * as XLSX from 'xlsx';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { 
  crmService, 
  ALLOWED_SYSTEM_TYPES, 
  normalizeSystemType, 
  validateMandatoryLeadFields 
} from './crmService';
import { auditService } from './auditService';
import { notificationService } from './notificationService';
import { authService } from './authService';
import { localTestStore } from './localTestStore';
import type { 
  Lead, 
  LeadImportBatch, 
  ImportRowError, 
  SkippedDuplicateInfo, 
  UserProfile, 
  LeadSource
} from '../types';

export interface ColumnMappingConfig {
  nameColumn: string;
  phoneColumn: string;
  systemTypeColumn?: string;
  discomColumn?: string;
  stateColumn?: string;
  pincodeColumn?: string;
  ebBillColumn?: string;
  emailColumn?: string;
  cityColumn?: string;
  addressColumn?: string;
  requirementColumn?: string;
  estimatedValueColumn?: string;
  sourceColumn?: string;
  campaignColumn?: string;
  selectedAdditionalColumns: string[]; // Up to 4 columns
}

export interface ParsedExcelResult {
  fileName: string;
  fileSize?: number;
  headers: string[];
  rows: Record<string, any>[];
  totalRows: number;
  suggestedMapping: ColumnMappingConfig;
  candidateAdditionalColumns: string[];
}

export interface ImportPreviewValidation {
  totalRows: number;
  validRowsCount: number;
  invalidRowsCount: number;
  duplicateRowsCount: number;
  eligibleSalesCount: number;
  validRows: Array<{
    rowIndex: number;
    name: string;
    phone: string;
    systemType: string;
    discomName: string;
    ebBill?: string;
    email?: string;
    city: string;
    state: string;
    pincode?: string;
    address: string;
    requirement?: string;
    estimatedValue?: number;
    source?: LeadSource;
    campaignName?: string;
    additionalFields: Record<string, any>;
    originalData: Record<string, any>;
  }>;
  invalidRows: ImportRowError[];
  duplicateRows: SkippedDuplicateInfo[];
  excludedColumns: string[];
}

/**
 * Normalizes phone numbers to standard 10-digit Indian format or clean digits
 */
export function normalizePhone(rawPhone: any): string {
  if (rawPhone === null || rawPhone === undefined) return '';
  const digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.substring(2);
  }
  if (digits.length > 10 && digits.startsWith('0')) {
    return digits.replace(/^0+/, '');
  }
  return digits;
}

/**
 * Validates email format
 */
export function isValidEmail(email: string): boolean {
  if (!email || !email.trim()) return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

/**
 * Sanitizes object by removing undefined fields recursively
 */
function sanitizeData<T extends Record<string, any>>(obj: T): T {
  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        clean[key] = sanitizeData(val);
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}

export const leadImportService = {
  /**
   * Parse uploaded Excel (.xlsx, .xls) or CSV file and suggest column mappings
   */
  async parseSpreadsheetFile(
    fileData: ArrayBuffer | Uint8Array, 
    fileName: string, 
    fileSize?: number
  ): Promise<ParsedExcelResult> {
    const workbook = XLSX.read(fileData, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new Error('The uploaded spreadsheet contains no sheets.');
    }

    const sheet = workbook.Sheets[sheetName];
    // Convert to row objects with defval: '' to preserve all columns
    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });
    if (!rawRows || rawRows.length === 0) {
      throw new Error('The uploaded file has no data rows.');
    }

    // Extract headers from first non-empty row keys
    const headers = Object.keys(rawRows[0] || {});

    // Automatically detect common column names
    const findHeader = (patterns: RegExp[]): string => {
      for (const pattern of patterns) {
        const found = headers.find(h => pattern.test(h.trim().toLowerCase()));
        if (found) return found;
      }
      return '';
    };

    const nameCol = findHeader([
      /^(full\s*name|customer\s*name|lead\s*name|contact\s*person|client\s*name)$/i,
      /^name$/i,
      /name/i,
    ]);

    const phoneCol = findHeader([
      /^(phone\s*number|mobile\s*number|contact\s*number|cell\s*number)$/i,
      /^(phone|mobile|cell|contact)$/i,
      /phone|mobile|contact/i,
    ]);

    const emailCol = findHeader([
      /^(email\s*address|e-mail\s*address|email\s*id)$/i,
      /^(email|e-mail|mail)$/i,
      /email/i,
    ]);

    const cityCol = findHeader([
      /^(city|town|district)$/i,
      /city|town/i,
    ]);

    const addressCol = findHeader([
      /^(address|street|location|site\s*address|site\s*location)$/i,
      /address|location/i,
    ]);

    const reqCol = findHeader([
      /^(customer\s*requirement|requirement|requirements|inquiry|project\s*requirement|notes|remarks)$/i,
      /requirement|inquiry/i,
    ]);

    const estValueCol = findHeader([
      /^(estimated\s*value|deal\s*value|budget|estimated\s*budget|value|amount)$/i,
      /budget|value/i,
    ]);

    const sourceCol = findHeader([
      /^(lead\s*source|source|channel)$/i,
      /source/i,
    ]);

    const campaignCol = findHeader([
      /^(campaign\s*name|campaign|ad\s*campaign|adset)$/i,
      /campaign/i,
    ]);

    const ebBillCol = findHeader([
      /^(eb\s*bill|eb\s*bill\s*no|eb\s*bill\s*number|eb\s*no|eb\s*number|tneb\s*consumer\s*number|consumer\s*no|consumer\s*number|electricity\s*bill)$/i,
      /^eb/i,
      /consumer.*no|bill.*no|eb.*bill/i,
    ]);

    const systemTypeCol = findHeader([
      /^(system\s*type|solar\s*system\s*type|system|product\s*type)$/i,
      /system.*type/i,
    ]);

    const discomCol = findHeader([
      /^(discom|discom\s*name|electricity\s*board|utility|eb\s*board)$/i,
      /discom|utility/i,
    ]);

    const stateCol = findHeader([
      /^(state|province|region)$/i,
      /state/i,
    ]);

    const pincodeCol = findHeader([
      /^(pincode|pin\s*code|zip|postal\s*code)$/i,
      /pincode|pin/i,
    ]);

    const mappedStandard = new Set(
      [nameCol, phoneCol, systemTypeCol, discomCol, stateCol, pincodeCol, ebBillCol, emailCol, cityCol, addressCol, reqCol, estValueCol, sourceCol, campaignCol].filter(Boolean)
    );

    // Unrecognized columns become candidate additional fields
    const candidateAdditionalColumns = headers.filter(h => !mappedStandard.has(h));

    // If file has exactly 3 columns (Name, Phone, EB Bill), prioritize the 3-column workflow
    const isThreeColumnFormat = headers.length === 3;
    const resolvedNameCol = nameCol || headers[0] || '';
    const resolvedPhoneCol = phoneCol || headers[1] || '';
    const resolvedEbBillCol = ebBillCol || (isThreeColumnFormat ? headers[2] : undefined);

    // By default, select up to the first 4 additional fields
    const selectedAdditional = isThreeColumnFormat ? [] : candidateAdditionalColumns.slice(0, 4);

    return {
      fileName,
      fileSize,
      headers,
      rows: rawRows,
      totalRows: rawRows.length,
      suggestedMapping: {
        nameColumn: resolvedNameCol,
        phoneColumn: resolvedPhoneCol,
        systemTypeColumn: systemTypeCol || undefined,
        discomColumn: discomCol || undefined,
        stateColumn: stateCol || undefined,
        pincodeColumn: pincodeCol || undefined,
        ebBillColumn: resolvedEbBillCol,
        emailColumn: emailCol || undefined,
        cityColumn: cityCol || undefined,
        addressColumn: addressCol || undefined,
        requirementColumn: reqCol || undefined,
        estimatedValueColumn: estValueCol || undefined,
        sourceColumn: sourceCol || undefined,
        campaignColumn: campaignCol || undefined,
        selectedAdditionalColumns: selectedAdditional,
      },
      candidateAdditionalColumns: isThreeColumnFormat ? [] : candidateAdditionalColumns,
    };
  },

  /**
   * Validate mapped data against CRM rules and detect duplicate records in the organization
   */
  async validatePreview(
    rows: Record<string, any>[],
    mapping: ColumnMappingConfig,
    organizationId: string
  ): Promise<ImportPreviewValidation> {
    if (!mapping.nameColumn || !mapping.phoneColumn) {
      throw new Error('Name and Phone Number column mappings are required.');
    }

    // Limit selected additional fields to maximum of 4
    const selectedAdditional = (mapping.selectedAdditionalColumns || []).slice(0, 4);

    // Calculate excluded columns
    const allMappedColumns = new Set([
      mapping.nameColumn,
      mapping.phoneColumn,
      mapping.systemTypeColumn,
      mapping.discomColumn,
      mapping.stateColumn,
      mapping.pincodeColumn,
      mapping.ebBillColumn,
      mapping.emailColumn,
      mapping.cityColumn,
      mapping.addressColumn,
      mapping.requirementColumn,
      mapping.estimatedValueColumn,
      mapping.sourceColumn,
      mapping.campaignColumn,
      ...selectedAdditional
    ].filter(Boolean));

    const sampleHeaders = rows.length > 0 ? Object.keys(rows[0]) : [];
    const excludedColumns = sampleHeaders.filter(h => !allMappedColumns.has(h));

    // Fetch existing leads in organization for duplicate checking
    const existingLeads = await crmService.getLeads(organizationId);
    const existingPhoneMap = new Map<string, Lead>();
    const existingEmailMap = new Map<string, Lead>();

    for (const lead of existingLeads) {
      const normPhone = normalizePhone(lead.phone);
      if (normPhone) existingPhoneMap.set(normPhone, lead);
      if (lead.email && lead.email.trim()) {
        existingEmailMap.set(lead.email.trim().toLowerCase(), lead);
      }
    }

    // Also fetch eligible salespeople count
    const users = await authService.getOrganizationUsers(organizationId);
    const eligibleSales = users.filter(u => u.active && (u.role === 'SALES' || u.role === 'ADMIN'));

    const validRows: ImportPreviewValidation['validRows'] = [];
    const invalidRows: ImportRowError[] = [];
    const duplicateRows: SkippedDuplicateInfo[] = [];

    // Track intra-file duplicates to avoid duplicates inside the same file
    const fileSeenPhones = new Set<string>();
    const fileSeenEmails = new Set<string>();

    rows.forEach((row, idx) => {
      const rowIndex = idx + 2; // 1-indexed Excel row (row 1 is header, data starts at row 2)
      const rowErrors: string[] = [];

      const rawName = String(row[mapping.nameColumn] || '').trim();
      const rawPhone = String(row[mapping.phoneColumn] || '').trim();
      const rawEmail = mapping.emailColumn ? String(row[mapping.emailColumn] || '').trim() : '';
      const rawEbBill = mapping.ebBillColumn ? String(row[mapping.ebBillColumn] || '').trim() : '';
      const rawSystemType = mapping.systemTypeColumn ? String(row[mapping.systemTypeColumn] || '').trim() : '';
      const rawDiscom = mapping.discomColumn ? String(row[mapping.discomColumn] || '').trim() : '';
      const rawCity = mapping.cityColumn ? String(row[mapping.cityColumn] || '').trim() : '';
      const rawAddress = mapping.addressColumn ? String(row[mapping.addressColumn] || '').trim() : '';
      const rawState = mapping.stateColumn ? String(row[mapping.stateColumn] || '').trim() : '';
      const rawPincode = mapping.pincodeColumn ? String(row[mapping.pincodeColumn] || '').trim() : '';

      // 1. Name validation (Required)
      if (!rawName) {
        rowErrors.push('Name is required.');
      }

      // 2. Phone validation (Required, normalized)
      const normPhone = normalizePhone(rawPhone);
      if (!normPhone) {
        rowErrors.push('Phone number is required.');
      } else if (normPhone.length < 10) {
        rowErrors.push(`Phone number must contain at least 10 digits (Found: "${rawPhone}").`);
      }

      // 3. System Type validation (Mandatory)
      const normalizedSys = normalizeSystemType(rawSystemType);
      if (!normalizedSys) {
        rowErrors.push('System Type is mandatory and cannot be empty.');
      } else if (!ALLOWED_SYSTEM_TYPES.some(t => t.toLowerCase() === normalizedSys.toLowerCase())) {
        rowErrors.push(`Invalid System Type "${rawSystemType}". Allowed: ${ALLOWED_SYSTEM_TYPES.join(', ')}.`);
      }

      // 4. Location validation (Mandatory)
      if (!rawAddress && !rawCity) {
        rowErrors.push('Location (Address / City) is mandatory.');
      }
      if (!rawState) {
        rowErrors.push('Location State is mandatory.');
      }

      // 5. DISCOM validation (Mandatory)
      if (!rawDiscom) {
        rowErrors.push('DISCOM name is mandatory.');
      }

      // 6. Email validation (Optional, format check)
      let cleanEmail: string | undefined = undefined;
      if (rawEmail) {
        if (!isValidEmail(rawEmail)) {
          rowErrors.push(`Invalid email address format: "${rawEmail}".`);
        } else {
          cleanEmail = rawEmail.toLowerCase();
        }
      }

      if (rowErrors.length > 0) {
        invalidRows.push({
          row: rowIndex,
          data: row,
          errors: rowErrors,
        });
        return;
      }

      // 5. Duplicate Check against existing Firestore leads
      let duplicateReason = '';
      let matchedLead: Lead | undefined = undefined;

      if (existingPhoneMap.has(normPhone)) {
        matchedLead = existingPhoneMap.get(normPhone);
        duplicateReason = `Phone number ${normPhone} already exists in CRM (Lead #${matchedLead?.leadNumber}).`;
      } else if (cleanEmail && existingEmailMap.has(cleanEmail)) {
        matchedLead = existingEmailMap.get(cleanEmail);
        duplicateReason = `Email ${cleanEmail} already exists in CRM (Lead #${matchedLead?.leadNumber}).`;
      } else if (rawEbBill) {
        const existingEbLead = existingLeads.find(l => 
          (l.ebBill && l.ebBill.trim() === rawEbBill) || 
          (l.discomDetails?.discomConsumerNumber && l.discomDetails.discomConsumerNumber.trim() === rawEbBill)
        );
        if (existingEbLead) {
          matchedLead = existingEbLead;
          duplicateReason = `EB Bill #${rawEbBill} already exists in CRM (Lead #${matchedLead?.leadNumber}).`;
        }
      }

      if (!duplicateReason) {
        if (fileSeenPhones.has(normPhone)) {
          duplicateReason = `Duplicate phone number ${normPhone} appears multiple times in this file.`;
        } else if (cleanEmail && fileSeenEmails.has(cleanEmail)) {
          duplicateReason = `Duplicate email ${cleanEmail} appears multiple times in this file.`;
        }
      }

      if (duplicateReason) {
        duplicateRows.push({
          row: rowIndex,
          phone: normPhone,
          email: cleanEmail,
          matchedLeadId: matchedLead?.id,
          matchedLeadNumber: matchedLead?.leadNumber,
          reason: duplicateReason,
        });
        return;
      }

      fileSeenPhones.add(normPhone);
      if (cleanEmail) fileSeenEmails.add(cleanEmail);

      // Collect up to 4 chosen additional fields
      const additionalFields: Record<string, any> = {};
      for (const col of selectedAdditional) {
        if (row[col] !== undefined && row[col] !== '') {
          additionalFields[col] = row[col];
        }
      }

      const requirement = mapping.requirementColumn ? String(row[mapping.requirementColumn] || '').trim() : '';
      const estimatedValue = mapping.estimatedValueColumn ? (Number(row[mapping.estimatedValueColumn]) || 0) : 0;
      const rawSource = mapping.sourceColumn ? String(row[mapping.sourceColumn] || '').trim() : 'Website';
      const campaignName = mapping.campaignColumn ? String(row[mapping.campaignColumn] || '').trim() : undefined;

      validRows.push({
        rowIndex,
        name: rawName,
        phone: normPhone,
        systemType: normalizedSys,
        discomName: rawDiscom,
        ebBill: rawEbBill || undefined,
        email: cleanEmail,
        city: rawCity || rawAddress,
        state: rawState,
        pincode: rawPincode || undefined,
        address: rawAddress || rawCity,
        requirement: requirement || undefined,
        estimatedValue: estimatedValue || 500000,
        source: (rawSource as LeadSource) || 'Website',
        campaignName: campaignName || undefined,
        additionalFields,
        originalData: row,
      });
    });

    return {
      totalRows: rows.length,
      validRowsCount: validRows.length,
      invalidRowsCount: invalidRows.length,
      duplicateRowsCount: duplicateRows.length,
      eligibleSalesCount: eligibleSales.length,
      validRows,
      invalidRows,
      duplicateRows,
      excludedColumns,
    };
  },

  /**
   * Convenience alias for validatePreview with (organizationId, rows, mapping) argument order
   */
  async validateAndPreviewImport(
    organizationId: string,
    rows: Record<string, any>[],
    mapping: ColumnMappingConfig
  ): Promise<ImportPreviewValidation> {
    return this.validatePreview(rows, mapping, organizationId);
  },

  /**
   * Fetch active sales team members eligible to receive assigned leads
   */
  async getEligibleSalesTeam(organizationId: string): Promise<UserProfile[]> {
    const allUsers = await authService.getOrganizationUsers(organizationId);
    // Eligible users: Active users with role 'SALES' (or Manager/Sales reps with sales duties)
    return allUsers.filter(u => 
      (u.active !== false && (u as any).isActive !== false) && 
      (u.role === 'SALES' || u.role === 'MANAGER')
    );
  },

  /**
   * Execute lead batch import with atomic round-robin assignment and Firestore persistence
   */
  async executeLeadImport(params: {
    organizationId: string;
    batchId?: string;
    fileName: string;
    fileSize?: number;
    validRows: ImportPreviewValidation['validRows'];
    invalidRows: ImportRowError[];
    skippedDuplicates: SkippedDuplicateInfo[];
    mapping: ColumnMappingConfig;
    excludedColumns: string[];
    user: { uid: string; name: string; role?: string };
  }): Promise<{
    batch: LeadImportBatch;
    createdLeads: Lead[];
    assignedCount: number;
    unassignedCount: number;
  }> {
    const { 
      organizationId, 
      fileName, 
      fileSize, 
      validRows, 
      invalidRows, 
      skippedDuplicates, 
      mapping, 
      excludedColumns, 
      user 
    } = params;

    // Strict Authorization Check: Admin, Manager, or Telecalling permitted (Sales/Technical blocked)
    const userRole = user.role || (await authService.getUserProfile(user.uid))?.role;
    if (userRole !== 'ADMIN' && userRole !== 'MANAGER' && userRole !== 'TELECALLING') {
      throw new Error('Unauthorized: Only Administrators, Managers, or Telecalling users have permission to import lead files.');
    }

    const now = new Date().toISOString();
    const batchId = params.batchId || `batch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const isTestMode = localTestStore.isTestModeActive();
    const batchRef = doc(db, 'leadImportBatches', batchId);

    // Idempotency check: Ensure batch is not re-imported twice
    if (!isTestMode) {
      try {
        const existingBatchSnap = await getDoc(batchRef);
        if (existingBatchSnap.exists() && existingBatchSnap.data().status === 'COMPLETED') {
          throw new Error(`Import batch "${batchId}" has already been processed. Duplicate import prevented.`);
        }
      } catch (batchErr: any) {
        if (batchErr?.message?.includes('already been processed')) {
          throw batchErr;
        }
        try {
          const seqSnap = await getDoc(doc(db, 'documentSequences', `batch_${batchId}`));
          if (seqSnap.exists() && seqSnap.data().status === 'COMPLETED') {
            throw new Error(`Import batch "${batchId}" has already been processed. Duplicate import prevented.`);
          }
        } catch (seqErr: any) {
          if (seqErr?.message?.includes('already been processed')) {
            throw seqErr;
          }
        }
      }
    }

    const createdLeads: Lead[] = [];

    // Process each valid row into canonical Lead model -> Telecalling Queue
    for (let i = 0; i < validRows.length; i++) {
      const rowItem = validRows[i];

      // Enforce mandatory validation before any creation (never bypass)
      const mandatoryCheck = validateMandatoryLeadFields({
        contactPerson: rowItem.name,
        phone: rowItem.phone,
        address: rowItem.address,
        city: rowItem.city,
        state: rowItem.state,
        systemType: rowItem.systemType,
        discomDetails: { discomName: rowItem.discomName },
      });
      if (!mandatoryCheck.valid) {
        throw new Error(`Row ${rowItem.rowIndex} failed mandatory field validation: ${mandatoryCheck.errors.join(' ')}`);
      }

      const created = await crmService.createLead({
        organizationId,
        contactPerson: rowItem.name,
        phone: rowItem.phone,
        email: rowItem.email || undefined,
        address: rowItem.address,
        city: rowItem.city,
        state: rowItem.state,
        pincode: rowItem.pincode || '',
        source: rowItem.source || 'Digital Ads',
        productInterest: 'Rooftop Solar PV Plant',
        requirement: rowItem.requirement || `Solar Inquiry from Excel Import (${fileName})`,
        estimatedValue: rowItem.estimatedValue || 500000,
        temperature: 'WARM',
        priority: 'MEDIUM',
        status: 'NEW',
        workflowStage: 'TELECALLING',
        systemType: mandatoryCheck.normalizedSystemType,
        discomDetails: {
          discomName: rowItem.discomName,
          discomConsumerNumber: rowItem.ebBill || '',
          serviceConnectionNumber: rowItem.ebBill || '',
        },
        technicalConfig: {
          proposedCapacityKw: 5,
          systemType: mandatoryCheck.normalizedSystemType,
        },
      }, user);

      // Attach import metadata on the created lead without duplicating lead documents
      await crmService.updateLead(created.id, {
        importBatchId: batchId,
        campaignName: rowItem.campaignName,
        ebBill: rowItem.ebBill || '',
        additionalFields: rowItem.additionalFields,
        originalImportedData: rowItem.originalData,
        assignmentStatus: 'UNASSIGNED',
      } as any, user);

      createdLeads.push({
        ...created,
        importBatchId: batchId,
        campaignName: rowItem.campaignName,
        ebBill: rowItem.ebBill || '',
        additionalFields: rowItem.additionalFields,
        originalImportedData: rowItem.originalData,
      });
    }

    const assignedCount = 0;
    const unassignedCount = createdLeads.length;

    // Consolidated Telecalling queue notification for imported batch
    if (createdLeads.length > 0) {
      await notificationService.createNotification({
        organizationId,
        recipientUserId: 'TELECALLING',
        recipientRole: 'TELECALLING',
        eventKey: `import_batch_telecalling_${batchId}`,
        type: 'NEW_LEAD_TELECALLING',
        priority: 'HIGH',
        title: 'New Imported Leads in Telecalling Queue',
        message: `${createdLeads.length} lead(s) imported from "${fileName}" entered the Telecalling queue for customer outreach.`,
        link: '/crm/leads',
        recordId: batchId,
        recordNumber: batchId,
      });
    }

    // Create and save Import Batch Record
    const mappedDict: Record<string, string> = {
      Name: mapping.nameColumn,
      Phone: mapping.phoneColumn,
    };
    if (mapping.systemTypeColumn) mappedDict['System Type'] = mapping.systemTypeColumn;
    if (mapping.discomColumn) mappedDict['DISCOM'] = mapping.discomColumn;
    if (mapping.stateColumn) mappedDict['State'] = mapping.stateColumn;
    if (mapping.emailColumn) mappedDict['Email'] = mapping.emailColumn;
    if (mapping.cityColumn) mappedDict['City'] = mapping.cityColumn;
    if (mapping.addressColumn) mappedDict['Address'] = mapping.addressColumn;
    if (mapping.requirementColumn) mappedDict['Requirement'] = mapping.requirementColumn;

    const batchRecord: LeadImportBatch = {
      id: batchId,
      organizationId,
      fileName,
      fileSize: fileSize || 0,
      uploadedBy: user.uid,
      uploadedByName: user.name,
      uploadedAt: now,
      totalRows: validRows.length + invalidRows.length + skippedDuplicates.length,
      successCount: validRows.length,
      invalidCount: invalidRows.length,
      duplicateCount: skippedDuplicates.length,
      assignedCount,
      unassignedCount,
      excludedColumns,
      mappedColumns: mappedDict,
      selectedAdditionalFields: mapping.selectedAdditionalColumns || [],
      status: invalidRows.length > 0 && validRows.length > 0 ? 'PARTIAL' : (validRows.length > 0 ? 'COMPLETED' : 'FAILED'),
      errorDetails: invalidRows,
      skippedDuplicates,
      leadIds: createdLeads.map(l => l.id),
      createdAt: now,
      updatedAt: now,
    };

    if (!isTestMode) {
      try {
        await setDoc(batchRef, sanitizeData(batchRecord));
      } catch {
        // Fallback: Store in documentSequences which is universally permitted in all Firestore rule sets
        const fallbackBatchRef = doc(db, 'documentSequences', `batch_${batchId}`);
        await setDoc(fallbackBatchRef, sanitizeData({
          ...batchRecord,
          isImportBatch: true,
        }));
      }
    }

    // Audit Batch Import action
    await auditService.logAction({
      organizationId,
      userId: user.uid,
      userName: user.name,
      action: 'LEAD_IMPORT',
      module: 'CRM',
      recordId: batchId,
      recordNumber: batchId,
      newData: {
        fileName,
        successCount: batchRecord.successCount,
        invalidCount: batchRecord.invalidCount,
        duplicateCount: batchRecord.duplicateCount,
        assignedCount,
        unassignedCount,
      },
      details: `Admin imported ${batchRecord.successCount} leads from ${fileName} (Batch ID: ${batchId})`,
    });

    return {
      batch: batchRecord,
      createdLeads,
      assignedCount,
      unassignedCount,
    };
  },

  /**
   * Fetch all import batches for an organization
   */
  async getImportBatches(organizationId: string): Promise<LeadImportBatch[]> {
    try {
      const batchesRef = collection(db, 'leadImportBatches');
      const q = query(batchesRef, where('organizationId', '==', organizationId));
      const snap = await getDocs(q);

      if (!snap.empty) {
        const batches = snap.docs.map(d => ({ id: d.id, ...d.data() } as LeadImportBatch));
        return batches.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      }
    } catch {
      // Fallback to documentSequences if leadImportBatches rule is pending
    }

    try {
      const seqRef = collection(db, 'documentSequences');
      const q = query(seqRef, where('organizationId', '==', organizationId), where('isImportBatch', '==', true));
      const snap = await getDocs(q);
      const batches = snap.docs.map(d => ({ id: d.id.replace(/^batch_/, ''), ...d.data() } as LeadImportBatch));
      return batches.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    } catch {
      return [];
    }
  },

  /**
   * Fetch single import batch by ID
   */
  async getBatchById(batchId: string): Promise<LeadImportBatch | null> {
    try {
      const docRef = doc(db, 'leadImportBatches', batchId);
      const snap = await getDoc(docRef);
      if (snap.exists()) return { id: snap.id, ...snap.data() } as LeadImportBatch;
    } catch {
      // Fallback to documentSequences
    }

    try {
      const docRef = doc(db, 'documentSequences', `batch_${batchId}`);
      const snap = await getDoc(docRef);
      if (snap.exists()) return { id: batchId, ...snap.data() } as LeadImportBatch;
    } catch {
      return null;
    }
    return null;
  },

  /**
   * Generate CSV content for row-level error reports
   */
  generateErrorReportCsv(batch: LeadImportBatch): string {
    const rows: string[] = ['Row Number,Errors,Raw Row Data'];
    const errorList = batch.errorDetails || (batch as any).rowErrors || [];

    if (errorList.length > 0) {
      for (const err of errorList) {
        const errorsArr = Array.isArray(err.errors) ? err.errors : (err.reason ? [err.reason] : ['Validation error']);
        const errorText = `"${errorsArr.join('; ').replace(/"/g, '""')}"`;
        const dataJson = `"${JSON.stringify(err.data || err.rawData || {}).replace(/"/g, '""')}"`;
        rows.push(`${err.row},${errorText},${dataJson}`);
      }
    }

    if (batch.skippedDuplicates && batch.skippedDuplicates.length > 0) {
      for (const dup of batch.skippedDuplicates) {
        const reason = `"Duplicate: ${(dup.reason || 'Existing customer').replace(/"/g, '""')}"`;
        const dupInfo = `"Phone: ${dup.phone}, Email: ${dup.email || 'N/A'}"`;
        rows.push(`${dup.row},${reason},${dupInfo}`);
      }
    }

    return rows.join('\n');
  },
};
