/**
 * Primary Super Administrator identity.
 *
 * Only this email may be bootstrapped as ADMIN automatically on first sign-in.
 * The password is NEVER stored in source code — it lives only in Firebase Authentication.
 * Keep this value in sync with SUPER_ADMIN_EMAIL in firestore.rules.
 */
export const SUPER_ADMIN_EMAILS = [
  'sreeduvarakarajendran@gmail.com',
  'phone_9790211303@videepsolar.com',
];

export const SUPER_ADMIN_EMAIL = 'sreeduvarakarajendran@gmail.com';
export const SUPER_ADMIN_DISPLAY_NAME = 'Duvaraka Rajendran';

export const isSuperAdminEmail = (email: string | null | undefined): boolean => {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  return SUPER_ADMIN_EMAILS.includes(clean);
};

