/**
 * Provision Technical Person in Firebase Authentication + Firestore Database.
 * 
 * Target User:
 *   Email: sreeduvaraka2003@gmail.com
 *   Password: Duvaraka_26
 *   Role: TECHNICAL (role_technical_org_videep_solar_main)
 *   Organization: org_videep_solar_main
 */
import { auth, db } from '../src/lib/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const TECH_EMAIL = 'sreeduvaraka2003@gmail.com';
const TECH_PASSWORD = 'Duvaraka_26';
const TECH_NAME = 'Sreedhu Varaka';
const ORG_ID = 'org_videep_solar_main';

const ADMIN_EMAIL = 'admin@videepsolar.com';
const ADMIN_PASSWORD = 'VideepAdmin@2026!';

async function main() {
  console.log('========================================================================');
  console.log(`☀️  PROVISIONING TECHNICAL PERSON IN FIREBASE AUTH & FIRESTORE DATABASE`);
  console.log('========================================================================\n');

  console.log(`▶ [Step 1] Verifying / Creating Firebase Auth user: ${TECH_EMAIL}`);
  let techUser;

  // 1. Check or create Firebase Auth account
  try {
    const cred = await signInWithEmailAndPassword(auth, TECH_EMAIL, TECH_PASSWORD);
    techUser = cred.user;
    console.log(`  ✔ Successfully authenticated existing Firebase Auth user (UID: ${techUser.uid})`);
  } catch (err: any) {
    const code = err?.code;
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
      try {
        const cred = await createUserWithEmailAndPassword(auth, TECH_EMAIL, TECH_PASSWORD);
        techUser = cred.user;
        console.log(`  ✔ Created new Firebase Auth user (UID: ${techUser.uid})`);
      } catch (createErr) {
        throw createErr;
      }
    } else {
      throw err;
    }
  }

  // 2. Ensure displayName is updated in Firebase Auth
  if (techUser.displayName !== TECH_NAME) {
    await updateProfile(techUser, { displayName: TECH_NAME });
    console.log(`  ✔ Updated Firebase Auth displayName to "${TECH_NAME}"`);
  }

  const techUid = techUser.uid;
  await signOut(auth);

  // 3. Authenticate as Admin to satisfy Firestore Security Rules (hasPermission('USER_MANAGE'))
  console.log(`\n▶ [Step 2] Authenticating as Admin (${ADMIN_EMAIL}) to provision user in Firestore...`);
  await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
  console.log(`  ✔ Admin signed in successfully.`);

  const now = new Date().toISOString();
  const userDocRef = doc(db, 'users', techUid);
  const existingSnap = await getDoc(userDocRef);

  const userData = {
    uid: techUid,
    id: techUid,
    organizationId: ORG_ID,
    name: TECH_NAME,
    displayName: TECH_NAME,
    email: TECH_EMAIL,
    phone: '+91 94433 12345',
    phoneNumber: '+91 94433 12345',
    roleId: `role_technical_${ORG_ID}`,
    role: 'TECHNICAL',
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

  console.log(`\n▶ [Step 3] Writing /users/${techUid} profile document to Firestore...`);
  await setDoc(userDocRef, userData, { merge: true });
  console.log(`  ✔ Firestore document /users/${techUid} written successfully.`);
  await signOut(auth);

  // 4. Verification: Sign in directly as the Technical Person
  console.log(`\n▶ [Step 4] Verifying direct login and profile fetch as ${TECH_EMAIL}...`);
  const verifyCred = await signInWithEmailAndPassword(auth, TECH_EMAIL, TECH_PASSWORD);
  console.log(`  ✔ Technical user login verified! (UID: ${verifyCred.user.uid})`);

  const verifySnap = await getDoc(doc(db, 'users', verifyCred.user.uid));
  if (!verifySnap.exists()) {
    throw new Error('Verification failed: User document was not found in Firestore!');
  }
  const verifiedData = verifySnap.data();
  console.log(`  ✔ Firestore user record fetched successfully:`);
  console.log(`     - Name:         ${verifiedData.name}`);
  console.log(`     - Email:        ${verifiedData.email}`);
  console.log(`     - Role:         ${verifiedData.role}`);
  console.log(`     - RoleId:       ${verifiedData.roleId}`);
  console.log(`     - Status:       ${verifiedData.status}`);
  console.log(`     - Organization: ${verifiedData.organizationId}`);

  await signOut(auth);

  console.log('\n========================================================================');
  console.log('✅ TECHNICAL PERSON SUCCESSFULLY CONFIGURED IN FIREBASE DATABASE');
  console.log(`   UID:      ${techUid}`);
  console.log(`   Email:    ${TECH_EMAIL}`);
  console.log(`   Password: ${TECH_PASSWORD}`);
  console.log(`   Role:     TECHNICAL`);
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('\n✖ Provisioning failed:', err);
  process.exit(1);
});
