import { Lead } from '@/types';

/**
 * Resolves the primary canonical customer/lead name across all modules.
 * In accordance with CRM requirements:
 * 1. The Consumer Name extracted from the EB Bill (ebConsumerName / serviceDetailsPdf.extractedData.consumerName)
 *    becomes the primary customer name when an EB bill is uploaded and verified.
 * 2. customerDisplayName (if explicitly set/verified)
 * 3. contactPerson / name
 * 4. companyName
 * 5. Fallback '—'
 */
export function getCanonicalCustomerName(lead?: Partial<Lead> | null): string {
  if (!lead) return '—';

  // 1. If explicitly manually edited/corrected by authorized user, honor manual correction
  if (lead.nameSource === 'MANUAL') {
    return lead.customerDisplayName?.trim() || lead.contactPerson?.trim() || lead.name?.trim() || '—';
  }

  // 2. EB Consumer Name from field or attached PDF extracted data (takes primary precedence)
  const ebName = 
    lead.ebConsumerName?.trim() || 
    lead.serviceDetailsPdf?.extractedData?.consumerName?.trim();

  if (ebName) {
    return ebName;
  }

  // 3. Primary customerDisplayName
  if (lead.customerDisplayName?.trim()) {
    return lead.customerDisplayName.trim();
  }

  // 4. Contact person or name
  if (lead.contactPerson?.trim()) {
    return lead.contactPerson.trim();
  }

  if (lead.name?.trim()) {
    return lead.name.trim();
  }

  // 5. Company name
  if (lead.companyName?.trim()) {
    return lead.companyName.trim();
  }

  return '—';
}

/**
 * Check whether a lead has an EB bill attached with an extracted consumer name that differs from current contactPerson
 */
export function hasEbConsumerNameDiscrepancy(lead?: Partial<Lead> | null): boolean {
  if (!lead) return false;
  const ebName = lead.serviceDetailsPdf?.extractedData?.consumerName?.trim() || lead.ebConsumerName?.trim();
  if (!ebName) return false;
  const currentName = lead.contactPerson?.trim() || lead.name?.trim() || '';
  return currentName !== ebName;
}
