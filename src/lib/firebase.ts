import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { 
  initializeFirestore, 
  getFirestore,
  persistentLocalCache, 
  persistentMultipleTabManager,
  memoryLocalCache,
  connectFirestoreEmulator,
  Firestore
} from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

// Environment helper supporting both Vite import.meta.env and Node.js process.env
const getEnvVar = (key: string, fallback: string = ''): string => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return import.meta.env[key];
    }
  } catch {
    // ignore
  }
  return (typeof process !== 'undefined' && process.env && process.env[key]) || fallback;
};

// Firebase client configuration
export const firebaseConfig = {
  apiKey: getEnvVar("VITE_FIREBASE_API_KEY", "AIzaSyAUMsZ4G-cEsV2cK64mp9F455S48bB1pFA"),
  authDomain: getEnvVar("VITE_FIREBASE_AUTH_DOMAIN", "videep-solar.firebaseapp.com"),
  projectId: getEnvVar("VITE_FIREBASE_PROJECT_ID", "videep-solar"),
  storageBucket: getEnvVar("VITE_FIREBASE_STORAGE_BUCKET", "videep-solar.firebasestorage.app"),
  messagingSenderId: getEnvVar("VITE_FIREBASE_MESSAGING_SENDER_ID", "882310689378"),
  appId: getEnvVar("VITE_FIREBASE_APP_ID", "1:882310689378:web:45b35bf9bc434d18bc173b"),
  measurementId: getEnvVar("VITE_FIREBASE_MEASUREMENT_ID", "G-ESRRGZE0QX") || undefined,
};

// Initialize Firebase App Singleton
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth
export const auth = getAuth(app);

// Initialize Firestore with Robust Single-Tab Persistence (avoids multi-tab sync assertion crash in Firebase 10.x)
let firestoreInstance: Firestore;
const isBrowser = typeof window !== 'undefined';

try {
  firestoreInstance = isBrowser 
    ? initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
        ignoreUndefinedProperties: true,
      })
    : initializeFirestore(app, {
        localCache: memoryLocalCache(),
        ignoreUndefinedProperties: true,
      });
} catch {
  try {
    firestoreInstance = getFirestore(app);
  } catch {
    firestoreInstance = initializeFirestore(app, {
      localCache: memoryLocalCache(),
      ignoreUndefinedProperties: true,
    });
  }
}

export const db = firestoreInstance;
export const storage = getStorage(app);
export const functions = getFunctions(app, 'asia-south1'); // Default to Mumbai region for low latency

// Optional Emulator connectivity for local testing
if (getEnvVar('VITE_USE_FIREBASE_EMULATORS') === 'true') {
  connectAuthEmulator(auth, 'http://localhost:9099');
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectStorageEmulator(storage, 'localhost', 9199);
  connectFunctionsEmulator(functions, 'localhost', 5001);
}

export default app;
