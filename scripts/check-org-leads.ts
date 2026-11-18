import { auth, db } from '../src/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';

async function checkOrgLeads() {
  await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  const q = query(collection(db, 'leads'), where('organizationId', '==', 'org_videep_solar_main'));
  const snap = await getDocs(q);
  console.log(`Leads in org_videep_solar_main: ${snap.size}`);
  snap.forEach(d => {
    console.log(d.id, d.data().leadNumber, d.data().contactPerson || d.data().name);
  });
}

checkOrgLeads().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
