import { auth, db } from '../src/lib/firebase.ts';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { resolveLoginIdentifier } from '../src/lib/authUtils.ts';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types.ts';

const ACCOUNTS = [
  { identifier: '9790211303', pass: 'Duvaraka_26', expectedRole: 'ADMIN', name: 'Duvaraka (Super Admin)' },
  { identifier: '9566777367', pass: 'Videep@2026', expectedRole: 'ADMIN', name: 'Prabha' },
  { identifier: '9566777261', pass: 'Videep@2026', expectedRole: 'MANAGER', name: 'Jeyanthi' },
  { identifier: '9944010555', pass: 'Videep@2026', expectedRole: 'MANAGER', name: 'Balravi' },
  { identifier: '9566777305', pass: 'Videep@2026', expectedRole: 'TECHNICAL', name: 'Prem' },
  { identifier: 'admin@videepsolar.com', pass: 'VideepAdmin@2026!', expectedRole: 'ADMIN', name: 'Master Admin' },
];

async function verifyAllLogins() {
  console.log('========================================================================');
  console.log('☀️  VERIFYING ALL PRODUCTION LOGINS & PROFILE HYDRATION');
  console.log('========================================================================\n');

  let passed = 0;

  for (const acc of ACCOUNTS) {
    try {
      const resolvedEmail = resolveLoginIdentifier(acc.identifier);
      const cred = await signInWithEmailAndPassword(auth, resolvedEmail, acc.pass);
      const user = cred.user;

      // 1. Fetch user doc
      const userDocRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userDocRef);
      if (!userSnap.exists()) {
        throw new Error(`User profile /users/${user.uid} not found!`);
      }
      const userData = userSnap.data();

      // 2. Fetch role doc
      let permissions = DEFAULT_ROLE_PERMISSIONS[userData.role as keyof typeof DEFAULT_ROLE_PERMISSIONS] || [];
      if (userData.roleId) {
        try {
          const roleSnap = await getDoc(doc(db, 'roles', userData.roleId));
          if (roleSnap.exists()) {
            permissions = roleSnap.data()?.permissions || permissions;
          }
        } catch (e: any) {
          console.warn(`    Warning on role fetch: ${e.message}`);
        }
      }

      // 3. Fetch org doc
      let orgName = 'Videep Solar Systems';
      if (userData.organizationId) {
        const orgSnap = await getDoc(doc(db, 'organizations', userData.organizationId));
        if (orgSnap.exists()) {
          orgName = orgSnap.data()?.name || orgName;
        }
      }

      console.log(`✔ [PASS] ${acc.name} (${acc.identifier})`);
      console.log(`   - Auth Email: ${user.email} (UID: ${user.uid})`);
      console.log(`   - Role: ${userData.role} (Expected: ${acc.expectedRole})`);
      console.log(`   - Org: ${orgName} (${userData.organizationId})`);
      console.log(`   - Permissions count: ${permissions.length}`);
      passed++;

      await signOut(auth);
    } catch (err: any) {
      console.error(`❌ [FAIL] ${acc.name} (${acc.identifier}):`, err.message);
    }
  }

  console.log('\n========================================================================');
  console.log(`SUMMARY: ${passed}/${ACCOUNTS.length} ACCOUNTS VERIFIED SUCCESSFULLY`);
  console.log('========================================================================\n');
}

verifyAllLogins().catch(console.error);
