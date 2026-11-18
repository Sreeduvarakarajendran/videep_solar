import { collection, getDocs, deleteDoc, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { db, auth } from '../src/lib/firebase';

async function purgeSalesOrdersAndLinkedData() {
  console.log('--- PURGING SALES ORDERS, DISPATCHES, AND STOCK RESERVATIONS ---');
  await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  console.log('Authenticated as admin@videepsolar.com');

  // 1. Delete all salesOrders
  const soSnap = await getDocs(collection(db, 'salesOrders'));
  console.log(`Found ${soSnap.size} salesOrders in Firestore.`);
  let soDeleted = 0;
  for (const d of soSnap.docs) {
    await deleteDoc(doc(db, 'salesOrders', d.id));
    soDeleted++;
  }
  console.log(`Successfully deleted ${soDeleted} salesOrders.`);

  // 2. Delete all dispatches
  const dspSnap = await getDocs(collection(db, 'dispatches'));
  console.log(`Found ${dspSnap.size} dispatches in Firestore.`);
  let dspDeleted = 0;
  for (const d of dspSnap.docs) {
    await deleteDoc(doc(db, 'dispatches', d.id));
    dspDeleted++;
  }
  console.log(`Successfully deleted ${dspDeleted} dispatches.`);

  // 3. Delete all stockReservations
  const resSnap = await getDocs(collection(db, 'stockReservations'));
  console.log(`Found ${resSnap.size} stockReservations in Firestore.`);
  let resDeleted = 0;
  for (const d of resSnap.docs) {
    await deleteDoc(doc(db, 'stockReservations', d.id));
    resDeleted++;
  }
  console.log(`Successfully deleted ${resDeleted} stockReservations.`);

  // 4. Clear salesOrderId and salesOrderNumber from all leads in Firestore
  const leadSnap = await getDocs(collection(db, 'leads'));
  let leadsCleaned = 0;
  for (const d of leadSnap.docs) {
    const data = d.data();
    if (data.salesOrderId || data.salesOrderNumber) {
      await updateDoc(doc(db, 'leads', d.id), {
        salesOrderId: null,
        salesOrderNumber: null,
      });
      leadsCleaned++;
    }
  }
  console.log(`Cleaned salesOrderId reference from ${leadsCleaned} leads.`);

  // 5. Final Verification
  const verifySo = await getDocs(collection(db, 'salesOrders'));
  const verifyDsp = await getDocs(collection(db, 'dispatches'));
  const verifyRes = await getDocs(collection(db, 'stockReservations'));
  console.log('Verification:');
  console.log(`- Remaining salesOrders: ${verifySo.size}`);
  console.log(`- Remaining dispatches: ${verifyDsp.size}`);
  console.log(`- Remaining stockReservations: ${verifyRes.size}`);
  console.log('--- PURGE COMPLETE ---');
}

purgeSalesOrdersAndLinkedData().catch(err => {
  console.error('Purge error:', err);
  process.exit(1);
});
