/**
 * Authentication and Login Identifier Utilities
 * Videep Solar Systems - Enterprise Architecture (Mobile)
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
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function toE164Phone(raw: string): string {
  const normalized = normalizePhoneNumber(raw);
  return normalized ? `+91${normalized}` : '';
}

export function isEmailIdentifier(identifier: string): boolean {
  if (!identifier) return false;
  return identifier.includes('@');
}

export function phoneToInternalEmail(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  return `phone_${normalized}@videepsolar.com`;
}

export function resolveLoginIdentifier(identifier: string): string {
  const trimmed = identifier.trim();
  if (isEmailIdentifier(trimmed)) {
    return trimmed.toLowerCase();
  }
  return phoneToInternalEmail(trimmed);
}
