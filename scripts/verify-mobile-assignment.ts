import { auth, db } from '../src/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';

async function verify() {
  console.log('=== VERIFYING MOBILE TECHNICIAN ASSIGNMENT QUERY ===');
  
  // Sign in as technical person
  const cred = await signInWithEmailAndPassword(auth, 'sreeduvaraka2003@gmail.com', 'Duvaraka_26');
  console.log(`✔ Authenticated as Technician: ${cred.user.email} (UID: ${cred.user.uid})`);

  // Run exact query used by mobile app
  const q = query(
    collection(db, 'leads'),
    where('organizationId', '==', 'org_videep_solar_main'),
    where('technicalEngineerId', '==', cred.user.uid)
  );

  const snap = await getDocs(q);
  console.log(`\n✔ Live Query returned ${snap.size} assigned leads for ${cred.user.email}:`);
  
  snap.forEach((d) => {
    const data = d.data();
    console.log(`\n-----------------------------------------`);
    console.log(`Lead Document ID: ${d.id}`);
    console.log(`Lead Number:      ${data.leadNumber}`);
    console.log(`Customer:         ${data.contactPerson || data.name}`);
    console.log(`Phone:            ${data.phone}`);
    console.log(`Address:          ${data.address}`);
    console.log(`Status:           ${data.status}`);
    console.log(`Plant Proposed:   ${data.salesOrderForm?.solarPlantCapacity}`);
    console.log(`Survey Status:    ${data.siteSurveyFormStatus}`);
    console.log(`Sales Order Form: ${data.salesOrderFormStatus} (Customer: ${data.salesOrderForm?.customerName})`);
  });

  if (snap.size === 0) {
    throw new Error('FAILED: Expected at least 1 lead assigned to technician.');
  }

  console.log(`\n✔ ALL TESTS PASSED: Technician mobile app will now display ${snap.size} assigned tasks!`);
}

verify().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
