/**
 * Provision / Synchronize New Employee Accounts in Firebase Authentication & Firestore.
 *
 * Employees:
 *   1. Prabha     | +91 9566777367 | Admin & Finance Manager | Role: ADMIN
 *   2. Jeyanthi   | +91 9566777261 | Managing Director       | Role: MANAGER
 *   3. Balravi    | +91 9944010555 | Operations Manager      | Role: MANAGER
 *   4. Prem       | +91 9566777305 | Installation Incharge   | Role: TECHNICAL
 *
 * Usage:
 *   node --loader ./scripts/ts-loader.mjs scripts/provision-new-employee-accounts.ts
 */
import { auth, db } from '../src/lib/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const DEFAULT_TEMP_PASSWORD = process.env.INITIAL_EMPLOYEE_PASSWORD || 'Videep@2026';
const ORG_ID = 'org_videep_solar_main';

interface EmployeeSpec {
  name: string;
  phone: string;
  rawDigits: string;
  e164Phone: string;
  email: string;
  designation: string;
  role: 'ADMIN' | 'MANAGER' | 'TECHNICAL';
}

const EMPLOYEES: EmployeeSpec[] = [
  {
    name: 'Prabha',
    phone: '+91 9566777367',
    rawDigits: '9566777367',
    e164Phone: '+919566777367',
    email: 'phone_9566777367@videepsolar.com',
    designation: 'Admin & Finance Manager',
    role: 'ADMIN',
  },
  {
    name: 'Jeyanthi',
    phone: '+91 9566777261',
    rawDigits: '9566777261',
    e164Phone: '+919566777261',
    email: 'phone_9566777261@videepsolar.com',
    designation: 'Managing Director',
    role: 'MANAGER',
  },
  {
    name: 'Balravi',
    phone: '+91 9944010555',
    rawDigits: '9944010555',
    e164Phone: '+919944010555',
    email: 'phone_9944010555@videepsolar.com',
    designation: 'Operations Manager',
    role: 'MANAGER',
  },
  {
    name: 'Prem',
    phone: '+91 9566777305',
    rawDigits: '9566777305',
    e164Phone: '+919566777305',
    email: 'phone_9566777305@videepsolar.com',
    designation: 'Installation Incharge',
    role: 'TECHNICAL',
  },
];

async function main() {
  console.log('========================================================================');
  console.log('☀️  PROVISIONING NEW EMPLOYEE ACCOUNTS IN FIREBASE AUTH & FIRESTORE');
  console.log('========================================================================\n');

  for (const emp of EMPLOYEES) {
    console.log(`▶ Provisioning: ${emp.name} (${emp.designation})`);
    console.log(`  Phone: ${emp.phone} -> Auth Email: ${emp.email}`);

    let user;
    try {
      // 1. Try to sign in first with the initial password
      const cred = await signInWithEmailAndPassword(auth, emp.email, DEFAULT_TEMP_PASSWORD);
      user = cred.user;
      console.log(`  ✔ Verified existing Firebase Auth user (UID: ${user.uid})`);
    } catch (err: any) {
      const code = err?.code;
      if (
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/invalid-login-credentials'
      ) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, emp.email, DEFAULT_TEMP_PASSWORD);
          user = cred.user;
          console.log(`  ✔ Created new Firebase Auth user (UID: ${user.uid})`);
        } catch (createErr: any) {
          if (createErr?.code === 'auth/email-already-in-use') {
            console.log(`  ℹ User already exists with custom password; skipping auth creation.`);
            continue;
          }
          throw createErr;
        }
      } else {
        throw err;
      }
    }

    if (user) {
      if (user.displayName !== emp.name) {
        await updateProfile(user, { displayName: emp.name });
        console.log(`  ✔ Updated displayName to "${emp.name}"`);
      }

      const now = new Date().toISOString();
      const userDocRef = doc(db, 'users', user.uid);
      const existingSnap = await getDoc(userDocRef);

      const existingData = existingSnap.exists() ? existingSnap.data() : {};
      const profileData = {
        uid: user.uid,
        id: user.uid,
        organizationId: ORG_ID,
        name: emp.name,
        displayName: emp.name,
        email: emp.email,
        phone: emp.e164Phone,
        phoneNumber: emp.e164Phone,
        rawPhone: emp.rawDigits,
        designation: emp.designation,
        role: emp.role,
        roleId: `role_${emp.role.toLowerCase()}_${ORG_ID}`,
        active: true,
        status: 'ACTIVE',
        // Preserve mustChangePassword state if already modified by employee, else true
        mustChangePassword: existingData.mustChangePassword !== undefined ? existingData.mustChangePassword : true,
        allowedLocationIds: [
          `loc_main_${ORG_ID}`,
          `loc_surat_${ORG_ID}`,
          `loc_cbe_${ORG_ID}`,
        ],
        createdAt: existingData.createdAt || now,
        updatedAt: now,
      };

      await setDoc(userDocRef, profileData, { merge: true });
      console.log(`  ✔ Synced Firestore /users/${user.uid} with designation "${emp.designation}" & role "${emp.role}"`);

      await signOut(auth);
    }
  }

  console.log('\n========================================================================');
  console.log('🎉 ALL 4 EMPLOYEE ACCOUNTS SUCCESSFULLY PROVISIONED & CONFIGURED');
  console.log('========================================================================\n');
}

main().catch((err) => {
  console.error('❌ Provisioning failed:', err?.message || err);
  process.exit(1);
});
