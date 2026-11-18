/**
 * Provision / Verify Sales Officer (SO) in Firebase Authentication + Firestore Database.
 *
 * Target User:
 *   Email: vinothkumarthangavel05@gmail.com (verified from vinothkumarthangavel05@gmail.)
 *   Role: SALES (role_sales_org_videep_solar_main)
 *   Organization: org_videep_solar_main
 *
 * Usage:
 *   ADMIN_EMAIL=sreeduvarakarajendran@gmail.com ADMIN_TEST_PASSWORD=... SALES_TEST_PASSWORD=... npx tsx scripts/provision-sales-person.ts
 *
 * Never hardcodes passwords in source control.
 */
import { auth, db } from '../src/lib/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const SALES_EMAIL = 'vinothkumarthangavel05@gmail.com';
const SALES_NAME = 'Vinoth Kumar Thangavel';
const ORG_ID = 'org_videep_solar_main';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'sreeduvarakarajendran@gmail.com';
const ADMIN_PASSWORD = process.env.ADMIN_TEST_PASSWORD || '';
const SALES_PASSWORD = process.env.SALES_TEST_PASSWORD || '';

async function main() {
  if (!SALES_PASSWORD || !ADMIN_PASSWORD) {
    throw new Error(
      'Missing environment variables: ADMIN_TEST_PASSWORD and SALES_TEST_PASSWORD are required to provision or verify Firebase users.'
    );
  }

  console.log('========================================================================');
  console.log('☀️  PROVISIONING SALES OFFICER (SO) IN FIREBASE AUTH & FIRESTORE');
  console.log('========================================================================\n');

  console.log(`▶ [Step 1] Verifying / Creating Firebase Auth user: ${SALES_EMAIL}`);
  let salesUser;

  try {
    const cred = await signInWithEmailAndPassword(auth, SALES_EMAIL, SALES_PASSWORD);
    salesUser = cred.user;
    console.log(`  ✔ Authenticated existing Firebase Auth user (UID: ${salesUser.uid})`);
  } catch (err: any) {
    const code = err?.code;
    if (
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/invalid-login-credentials'
    ) {
      const cred = await createUserWithEmailAndPassword(auth, SALES_EMAIL, SALES_PASSWORD);
      salesUser = cred.user;
      console.log(`  ✔ Created new Firebase Auth user (UID: ${salesUser.uid})`);
    } else {
      throw err;
    }
  }

  if (salesUser.displayName !== SALES_NAME) {
    await updateProfile(salesUser, { displayName: SALES_NAME });
    console.log(`  ✔ Updated Firebase Auth displayName to "${SALES_NAME}"`);
  }

  const salesUid = salesUser.uid;
  await signOut(auth);

  console.log(`\n▶ [Step 2] Authenticating as Admin (${ADMIN_EMAIL}) to write /users/${salesUid}...`);
  await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);

  const now = new Date().toISOString();
  const userDocRef = doc(db, 'users', salesUid);
  const existingSnap = await getDoc(userDocRef);

  const userData = {
    uid: salesUid,
    id: salesUid,
    organizationId: ORG_ID,
    name: SALES_NAME,
    displayName: SALES_NAME,
    email: SALES_EMAIL,
    phone: '+91 98422 00005',
    phoneNumber: '+91 98422 00005',
    roleId: `role_sales_${ORG_ID}`,
    role: 'SALES',
    active: true,
    status: 'ACTIVE',
    allowedLocationIds: [
      `loc_main_${ORG_ID}`,
      `loc_surat_${ORG_ID}`,
      `loc_cbe_${ORG_ID}`,
    ],
    updatedAt: now,
    ...(existingSnap.exists() ? {} : { createdAt: now }),
  };

  await setDoc(userDocRef, userData, { merge: true });
  console.log(`  ✔ Firestore /users/${salesUid} synced with role=SALES, org=${ORG_ID}.`);
  await signOut(auth);

  console.log('\n▶ [Step 3] Verifying direct Sales Officer sign-in & Firestore profile read...');
  const verifyCred = await signInWithEmailAndPassword(auth, SALES_EMAIL, SALES_PASSWORD);
  const verifySnap = await getDoc(doc(db, 'users', verifyCred.user.uid));
  if (!verifySnap.exists()) {
    throw new Error('Verification failed: /users/{uid} document not found after provisioning.');
  }
  const verified = verifySnap.data();
  console.log(`  ✔ Verified UID: ${verifyCred.user.uid}, Role: ${verified.role}, Org: ${verified.organizationId}`);
  await signOut(auth);
  console.log('\n🎉 SALES OFFICER PROVISIONING COMPLETE!');
}

main().catch((err) => {
  console.error('❌ Provisioning failed:', err?.message || err);
  process.exit(1);
});

