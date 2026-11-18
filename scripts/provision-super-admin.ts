/**
 * Provision the Primary Super Administrator in Firebase Authentication + Firestore.
 *
 * The password is read from the environment at runtime and is NEVER written to source code.
 *
 * Usage:
 *   SUPER_ADMIN_PASSWORD='<password>' npx tsx scripts/provision-super-admin.ts
 *
 * Idempotent: if the account already exists with this password, it only (re)syncs the
 * display name and the ADMIN profile / organization / role documents.
 */
import { auth, db } from '../src/lib/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types';
import { SUPER_ADMIN_EMAIL, SUPER_ADMIN_DISPLAY_NAME } from '../src/config/superAdmin';

const ORG_ID = 'org_videep_solar_main';

async function main() {
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!password) {
    console.error('✖ SUPER_ADMIN_PASSWORD environment variable is required.');
    process.exit(1);
  }

  console.log(`▶ Provisioning Primary Super Administrator: ${SUPER_ADMIN_EMAIL}`);

  // 1. Sign in, or create the Firebase Auth account if it does not exist yet.
  let user;
  try {
    user = (await signInWithEmailAndPassword(auth, SUPER_ADMIN_EMAIL, password)).user;
    console.log(`  ✔ Existing Firebase Auth account verified (UID: ${user.uid})`);
  } catch (err: any) {
    const code = err?.code as string | undefined;
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
      try {
        user = (await createUserWithEmailAndPassword(auth, SUPER_ADMIN_EMAIL, password)).user;
        console.log(`  ✔ Firebase Auth account created (UID: ${user.uid})`);
      } catch (createErr: any) {
        if (createErr?.code === 'auth/email-already-in-use') {
          console.error('✖ An account with this email already exists but the password did not match.');
          console.error('  Reset it via "Forgot password?" in the app, then re-run this script with the new password.');
          process.exit(1);
        }
        throw createErr;
      }
    } else {
      throw err;
    }
  }

  // 2. Sync the user name to Firebase Auth.
  if (user.displayName !== SUPER_ADMIN_DISPLAY_NAME) {
    await updateProfile(user, { displayName: SUPER_ADMIN_DISPLAY_NAME });
    console.log(`  ✔ Firebase Auth displayName set to "${SUPER_ADMIN_DISPLAY_NAME}"`);
  }

  const now = new Date().toISOString();

  // 3. ADMIN user profile (must be written first so subsequent writes pass security rules).
  const userRef = doc(db, 'users', user.uid);
  const existing = await getDoc(userRef);
  await setDoc(userRef, {
    uid: user.uid,
    id: user.uid,
    organizationId: ORG_ID,
    name: SUPER_ADMIN_DISPLAY_NAME,
    displayName: SUPER_ADMIN_DISPLAY_NAME,
    email: SUPER_ADMIN_EMAIL,
    roleId: 'role_admin',
    role: 'ADMIN',
    active: true,
    status: 'ACTIVE',
    isSuperAdmin: true,
    updatedAt: now,
    ...(existing.exists() ? {} : { createdAt: now }),
  }, { merge: true });
  console.log(`  ✔ /users/${user.uid} → role ADMIN, org ${ORG_ID}`);

  // 4. Organization (only create if missing; never overwrite live company settings).
  const orgRef = doc(db, 'organizations', ORG_ID);
  if (!(await getDoc(orgRef)).exists()) {
    await setDoc(orgRef, {
      id: ORG_ID,
      name: 'Videep Solar Systems',
      legalName: 'Videep Solar Systems Private Limited',
      gstin: '24AAACV1234F1Z8',
      pan: 'AAACV1234F',
      email: SUPER_ADMIN_EMAIL,
      address: {
        street: 'Videep Solar House, Ring Road',
        city: 'Surat',
        state: 'Gujarat',
        pincode: '395002',
        country: 'India',
      },
      settings: { currency: 'INR', fiscalYearStartMonth: 4, solarSplitTaxEnabled: true, defaultStateCode: '24' },
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    });
    console.log(`  ✔ /organizations/${ORG_ID} created`);
  } else {
    console.log(`  ✔ /organizations/${ORG_ID} already exists (left unchanged)`);
  }

  // 5. ADMIN role definition with all permissions.
  await setDoc(doc(db, 'roles', 'role_admin'), {
    id: 'role_admin',
    organizationId: ORG_ID,
    name: 'ADMIN',
    description: 'Super-user with unrestricted access across all modules.',
    isSystemRole: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN,
    updatedAt: now,
  }, { merge: true });
  console.log(`  ✔ /roles/role_admin → ${DEFAULT_ROLE_PERMISSIONS.ADMIN.length} permissions`);

  await signOut(auth);
  console.log('\n🎉 Primary Super Administrator is ready. Sign in from the app login screen.');
  process.exit(0);
}

main().catch((err) => {
  console.error('✖ Provisioning failed:', err?.code || '', err?.message || err);
  if (err?.code === 'auth/operation-not-allowed') {
    console.error('  Enable "Email/Password" in Firebase Console → Authentication → Sign-in method.');
  }
  process.exit(1);
});
