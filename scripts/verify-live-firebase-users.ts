/**
 * Read-only verification of role accounts in live Firestore /users for org_videep_solar_main.
 * Usage: ADMIN_EMAIL=... ADMIN_TEST_PASSWORD=... npx tsx scripts/verify-live-firebase-users.ts
 */
import { auth, db } from '../src/lib/firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@videepsolar.com';
  const adminPassword = process.env.ADMIN_TEST_PASSWORD || '';
  if (!adminPassword) {
    throw new Error('ADMIN_TEST_PASSWORD is required.');
  }

  await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
  const q = query(collection(db, 'users'), where('organizationId', '==', 'org_videep_solar_main'));
  const snap = await getDocs(q);

  const users = snap.docs.map((d) => {
    const data = d.data();
    return {
      uid: d.id,
      email: data.email,
      role: data.role,
      active: data.active,
      status: data.status,
      organizationId: data.organizationId,
    };
  });

  console.log('Live /users in org_videep_solar_main:', JSON.stringify(users, null, 2));

  const targets = [
    { email: 'sreeduvarakarajendran@gmail.com', role: 'ADMIN' },
    { email: 'vinothkumarthangavel05@gmail.com', role: 'SALES' },
    { email: 'sreeduvaraka2003@gmail.com', role: 'TECHNICAL' },
  ];

  for (const t of targets) {
    const match = users.find((u) => String(u.email || '').toLowerCase() === t.email);
    if (!match) {
      console.warn(`⚠️ Missing Firestore /users doc for ${t.email} (expected ${t.role})`);
    } else {
      console.log(`✔ Found ${t.email} -> UID=${match.uid}, Role=${match.role}, Active=${match.active}`);
    }
  }

  await signOut(auth);
}

main().catch((err) => {
  console.error('❌ Verification error:', err?.message || err);
  process.exit(1);
});
