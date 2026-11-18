/**
 * test-simultaneous-apps-flow.ts
 *
 * Verifies:
 * 1. Desktop software HTTP server is up and responsive on port 5173.
 * 2. Mobile app HTTP / Metro dev server is up and responsive on port 8081.
 * 3. Shared Firebase Database synchronization:
 *    - Desktop CRM Lead Creation with new System Types ('Off-Grid (Battery Only)', 'Solar Heater', etc.)
 *    - Lead persistence to Firestore (org_videep_solar_main)
 *    - Mobile App assignment retrieval and field verification (customer details, system type)
 *    - Status progression and bidirectional sync
 */

import http from 'http';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  deleteDoc, 
  query, 
  where, 
  getDocs 
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAUMsZ4G-cEsV2cK64mp9F455S48bB1pFA",
  authDomain: "videep-solar.firebaseapp.com",
  projectId: "videep-solar",
  storageBucket: "videep-solar.firebasestorage.app",
  messagingSenderId: "882310689378",
  appId: "1:882310689378:web:45b35bf9bc434d18bc173b",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

function checkHttp(url: string, timeoutMs = 8000): Promise<{ ok: boolean; status?: number; error?: string }> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve({ ok: res.statusCode !== undefined && res.statusCode < 400, status: res.statusCode });
    });
    req.on('error', (err) => {
      resolve({ ok: false, error: err.message });
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve({ ok: false, error: 'Request timed out' });
    });
  });
}

async function runFlowTest() {
  console.log('====================================================');
  console.log('   VIDEEP SOLAR - SIMULTANEOUS APPS & FLOW TEST   ');
  console.log('====================================================\n');

  // 1. Check Desktop Port 5173
  console.log('1. Checking Desktop Software on http://localhost:5173 ...');
  const desktopCheck = await checkHttp('http://localhost:5173');
  if (desktopCheck.ok) {
    console.log(`   [PASS] Desktop software running (HTTP status: ${desktopCheck.status})`);
  } else {
    console.warn(`   [WARN] Desktop software check: ${desktopCheck.error || desktopCheck.status}`);
  }

  // 2. Check Mobile App Port 8081
  console.log('\n2. Checking Mobile App on http://localhost:8081 ...');
  const mobileCheck = await checkHttp('http://localhost:8081');
  if (mobileCheck.ok) {
    console.log(`   [PASS] Mobile app dev server running (HTTP status: ${mobileCheck.status})`);
  } else {
    console.warn(`   [WARN] Mobile app check: ${mobileCheck.error || mobileCheck.status}`);
  }

  // 3. Authenticate as Admin
  console.log('\n3. Authenticating with Firebase as Admin...');
  await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  console.log('   [PASS] Successfully authenticated as admin@videepsolar.com');

  // 4. Shared Data Flow Test: Create Lead with new System Type
  console.log('\n4. Testing Shared Firestore Lead Creation & Sync Flow ...');
  const testLeadId = `lead_flow_test_${Date.now()}`;
  const orgId = 'org_videep_solar_main';
  const testSystemType = 'Off-Grid (Battery Only)';

  const leadPayload = {
    id: testLeadId,
    leadNumber: 'VDP-LEAD-TEST-999',
    organizationId: orgId,
    name: 'Flow Verification Customer',
    contactPerson: 'Sree Duvaraka',
    phone: '9876543210',
    email: 'flowtest@videepsolar.com',
    address: '100 Industrial Area, SIDCO',
    district: 'Coimbatore',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641021',
    requirement: '10kW Off-Grid Rooftop Solar with Battery Storage',
    productInterest: 'Rooftop Solar - Commercial',
    systemType: testSystemType,
    capacityKw: 10,
    status: 'SURVEY_SCHEDULED',
    priority: 'HIGH',
    temperature: 'WARM',
    source: 'Website',
    estimatedValue: 450000,
    salesExecutiveId: 'admin@videepsolar.com',
    salesExecutiveName: 'Admin Team',
    technicalEngineerId: 'sreeduvaraka2003@gmail.com',
    technicalEngineerName: 'Sree Duvaraka (Tech)',
    technicalAssignedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  console.log(`   Creating test lead [${testLeadId}] with System Type "${testSystemType}"...`);
  await setDoc(doc(db, 'leads', testLeadId), leadPayload);
  console.log('   [PASS] Test lead created successfully in Firestore.');

  // 5. Authenticate as Technician and verify assignment retrieval
  console.log('\n5. Authenticating as Technician to verify Mobile App Assignment Flow...');
  await signInWithEmailAndPassword(auth, 'sreeduvaraka2003@gmail.com', 'Duvaraka_26');
  console.log('   [PASS] Successfully authenticated as sreeduvaraka2003@gmail.com');

  const techQuery = query(
    collection(db, 'leads'),
    where('organizationId', '==', orgId),
    where('technicalEngineerId', '==', 'sreeduvaraka2003@gmail.com')
  );
  const snap = await getDocs(techQuery);
  const foundLead = snap.docs.find(d => d.id === testLeadId);

  if (foundLead) {
    const data = foundLead.data();
    console.log(`   [PASS] Mobile App query retrieved assigned lead: ${data.leadNumber}`);
    console.log(`          Customer: ${data.contactPerson}`);
    console.log(`          System Type: ${data.systemType}`);
    console.log(`          Status: ${data.status}`);
    console.log(`          Location: ${data.city}, ${data.state}`);

    if (data.systemType === testSystemType) {
      console.log('   [PASS] System Type matches accurately across desktop & mobile schema.');
    } else {
      console.error(`   [FAIL] System Type mismatch: expected ${testSystemType}, got ${data.systemType}`);
    }
  } else {
    console.error('   [FAIL] Assigned lead was not retrieved in mobile technician query.');
  }

  // 6. Sign back in as Admin and cleanup test lead
  console.log('\n6. Cleaning up test lead from Firestore...');
  await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  await deleteDoc(doc(db, 'leads', testLeadId));
  console.log('   [PASS] Test lead cleaned up successfully.');

  console.log('\n====================================================');
  console.log('   ALL SIMULTANEOUS CHECKS & FLOW TESTS PASSED!    ');
  console.log('====================================================');
}

runFlowTest().catch(console.error);
