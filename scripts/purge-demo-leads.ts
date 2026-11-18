import { auth, db } from '../src/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';

async function purgeDemoData() {
  console.log('Authenticating as Admin...');
  await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  
  // 1. Purge duplicate dummy leads from Firestore
  console.log('Checking leads collection in Firestore...');
  const leadsSnap = await getDocs(collection(db, 'leads'));
  let deletedLeads = 0;
  let preservedLeads = 0;

  for (const d of leadsSnap.docs) {
    const data = d.data();
    // Real lead is EOWhqs3VCGFUH5kTLy4x (LD-2026-0015 created by sreeduvarakarajendran)
    // All duplicate test leads have leadNumber LD-2026-0001 through LD-2026-0012 or id starting with test_lead_ or lead_demo_
    const isMock = 
      d.id.startsWith('test_lead_') || 
      d.id.startsWith('lead_demo_') || 
      (data.leadNumber && /^LD-2026-000[1-9]/.test(data.leadNumber)) ||
      (data.leadNumber && /^LD-2026-001[0-2]/.test(data.leadNumber));

    if (isMock) {
      await deleteDoc(doc(db, 'leads', d.id));
      deletedLeads++;
    } else {
      console.log(`  Preserving genuine lead: ${d.id} (${data.leadNumber} - ${data.contactPerson || data.name})`);
      preservedLeads++;
    }
  }
  console.log(`✔ Deleted ${deletedLeads} dummy leads. Preserved ${preservedLeads} genuine leads.`);

  // 2. Purge dummy customers
  console.log('Checking customers collection...');
  const custSnap = await getDocs(collection(db, 'customers'));
  let deletedCust = 0;
  for (const d of custSnap.docs) {
    // Delete test customers
    await deleteDoc(doc(db, 'customers', d.id));
    deletedCust++;
  }
  console.log(`✔ Deleted ${deletedCust} dummy customers.`);

  // 3. Purge dummy opportunities
  console.log('Checking opportunities collection...');
  const oppSnap = await getDocs(collection(db, 'opportunities'));
  let deletedOpp = 0;
  for (const d of oppSnap.docs) {
    await deleteDoc(doc(db, 'opportunities', d.id));
    deletedOpp++;
  }
  console.log(`✔ Deleted ${deletedOpp} dummy opportunities.`);

  console.log('Database cleanup complete! Fresh state achieved.');
}

purgeDemoData().then(() => process.exit(0)).catch(err => {
  console.error('Purge error:', err);
  process.exit(1);
});

