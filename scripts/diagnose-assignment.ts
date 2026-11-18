import { auth, db } from '../src/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';

async function diagnose() {
  console.log('=== DIAGNOSING LIVE FIRESTORE BACKEND ===');
  
  // 1. Sign in as admin to read all leads
  await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  console.log('✔ Authenticated as Admin.');

  // 2. Fetch all leads in org_videep_solar_main
  const leadsRef = collection(db, 'leads');
  const snap = await getDocs(leadsRef);
  console.log(`Total leads in Firestore across all orgs: ${snap.size}`);

  let techAssignedLeads: any[] = [];
  snap.forEach(d => {
    const data = d.data();
    console.log(`Lead ID: ${d.id} | No: ${data.leadNumber} | Customer: ${data.contactPerson || data.name} | Org: ${data.organizationId} | TechID: ${data.technicalEngineerId} | TechName: ${data.technicalEngineerName} | Status: ${data.siteSurveyFormStatus || data.status}`);
    if (data.technicalEngineerId) {
      techAssignedLeads.push({ id: d.id, ...data });
    }
  });

  console.log(`\nLeads with technicalEngineerId populated: ${techAssignedLeads.length}`);
  
  // 3. Check technical person UID
  const techCred = await signInWithEmailAndPassword(auth, 'sreeduvaraka2003@gmail.com', 'Duvaraka_26');
  console.log(`Technical Person UID in Firebase Auth: ${techCred.user.uid}`);

  const matchingForTech = techAssignedLeads.filter(l => 
    l.technicalEngineerId === techCred.user.uid || 
    l.assignedTechnicalId === techCred.user.uid ||
    (l.technicalEngineerName && l.technicalEngineerName.toLowerCase().includes('sreedu'))
  );
  console.log(`Leads matching Sreedhu UID (${techCred.user.uid}): ${matchingForTech.length}`);
}

diagnose().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
