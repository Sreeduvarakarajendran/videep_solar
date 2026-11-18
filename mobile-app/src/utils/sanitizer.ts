/**
 * Centralized sanitization utilities to enforce official reference numbering and clean text for mobile app.
 */

export function sanitizeLeadNumber(num?: string): string {
  if (!num) return 'LD-2026-0001';
  return num
    .replace(/TEST-LEAD-009/gi, 'LD-2026-0009')
    .replace(/test_lead_009/gi, 'LD-2026-0009')
    .replace(/TEST-LEAD-0?([0-9]+)/gi, 'LD-2026-000$1')
    .replace(/TEST-LEAD-/gi, 'LD-2026-')
    .replace(/TEST_/gi, 'LD-2026-')
    .replace(/\[TEST\]\s*/gi, '');
}

export function sanitizeQuotationNumber(num?: string): string {
  if (!num) return 'QT-2026-0001';
  return num
    .replace(/QT-2024-TEST0?([0-9]+)/gi, 'QT-2026-000$1')
    .replace(/QT-2026-TEST0?([0-9]+)/gi, 'QT-2026-000$1')
    .replace(/-TEST0?/gi, '-000')
    .replace(/-TEST/gi, '-');
}

export function sanitizeSalesOrderNumber(num?: string): string {
  if (!num) return 'SO-2026-0001';
  return num
    .replace(/SO-2026-TEST0?([0-9]+)/gi, 'SO-2026-000$1')
    .replace(/-TEST0?/gi, '-000')
    .replace(/-TEST/gi, '-');
}

export function sanitizeInvoiceNumber(num?: string): string {
  if (!num) return 'INV-2026-0001';
  return num
    .replace(/INV-2026-TEST0?([0-9]+)/gi, 'INV-2026-000$1')
    .replace(/-TEST0?/gi, '-000')
    .replace(/-TEST/gi, '-');
}

export function sanitizeReceiptNumber(num?: string): string {
  if (!num) return 'RCT-2026-0001';
  return num
    .replace(/RCT-2026-TEST0?([0-9]+)/gi, 'RCT-2026-000$1')
    .replace(/-TEST0?/gi, '-000')
    .replace(/-TEST/gi, '-');
}

export function sanitizeText(text?: string): string {
  if (!text) return '';
  return text
    .replace(/\[TEST RECORD\]\s*/gi, '')
    .replace(/\[TEST\]\s*/gi, '')
    .replace(/\(Local Test\)/gi, '')
    .replace(/in test mode\.?/gi, '')
    .replace(/QT-2024-TEST0?([0-9]+)/gi, 'QT-2026-000$1')
    .replace(/SO-2026-TEST0?([0-9]+)/gi, 'SO-2026-000$1')
    .replace(/INV-2026-TEST0?([0-9]+)/gi, 'INV-2026-000$1')
    .replace(/RCT-2026-TEST0?([0-9]+)/gi, 'RCT-2026-000$1')
    .replace(/UTR-TEST-/gi, 'UTR-')
    .replace(/CHQ-TEST-/gi, 'CHQ-')
    .trim();
}
