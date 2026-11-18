/**
 * Authentication and Login Identifier Utilities
 * Videep Solar Systems - Enterprise Architecture
 */

/**
 * Strips all non-digit characters and normalizes phone number to standard 10-digit format.
 * Supports:
 * - 10-digit Indian numbers: 9566777367 -> 9566777367
 * - With +91: +91 9566777367 -> 9566777367
 * - With 0: 09566777367 -> 9566777367
 * - With 91: 919566777367 -> 9566777367
 */
export function normalizePhoneNumber(raw: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return digits;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 13 && digits.startsWith('091')) {
    return digits.slice(3);
  }
  // Return last 10 digits if longer, or digits as is
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/**
 * Returns phone in standard E.164 format: +91XXXXXXXXXX
 */
export function toE164Phone(raw: string): string {
  const normalized = normalizePhoneNumber(raw);
  return normalized ? `+91${normalized}` : '';
}

/**
 * Check if the provided identifier is an email address
 */
export function isEmailIdentifier(identifier: string): boolean {
  if (!identifier) return false;
  return identifier.includes('@');
}

/**
 * Maps a normalized phone number to its internal Firebase Auth email identity.
 */
export function phoneToInternalEmail(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  return `phone_${normalized}@videepsolar.com`;
}

/**
 * Resolves a login identifier (phone number or email address) to the email
 * identity accepted by Firebase Authentication.
 */
export function resolveLoginIdentifier(identifier: string): string {
  const trimmed = identifier.trim();
  if (isEmailIdentifier(trimmed)) {
    return trimmed.toLowerCase();
  }
  return phoneToInternalEmail(trimmed);
}
