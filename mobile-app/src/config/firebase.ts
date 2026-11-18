import { 
  initializeApp, 
  getApps, 
  getApp 
} from 'firebase/app';
import * as firebaseAppModule from 'firebase/app';
import { 
  initializeAuth, 
  getAuth, 
  type Auth 
} from 'firebase/auth';
import * as firebaseAuthModule from 'firebase/auth';
import { 
  getFirestore, 
  type Firestore, 
  initializeFirestore 
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Synchronize component registry across CJS/ESM to protect against Metro dual-package hazard
try {
  const _registerComponent = (firebaseAppModule as any)._registerComponent;
  const cjsApp = require('@firebase/app');
  if (_registerComponent && cjsApp && cjsApp._components) {
    cjsApp._components.forEach((comp: any) => {
      try {
        _registerComponent(comp);
      } catch {}
    });
  }
} catch {}

export const firebaseConfig = {
  apiKey: "AIzaSyAUMsZ4G-cEsV2cK64mp9F455S48bB1pFA",
  authDomain: "videep-solar.firebaseapp.com",
  projectId: "videep-solar",
  storageBucket: "videep-solar.firebasestorage.app",
  messagingSenderId: "882310689378",
  appId: "1:882310689378:web:45b35bf9bc434d18bc173b",
};

// Initialize or reuse Firebase App Singleton
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Resolve the actual AsyncStorage instance safely across bundler module wrappers
const actualStorage = (AsyncStorage as any)?.default?.setItem 
  ? (AsyncStorage as any).default 
  : (AsyncStorage as any)?.setItem 
    ? AsyncStorage 
    : (AsyncStorage as any)?.default || AsyncStorage;

// Initialize Auth with React Native AsyncStorage Persistence (with fallback for Fast Refresh / Test)
let authInstance: Auth;
try {
  const getReactNativePersistence = (firebaseAuthModule as any).getReactNativePersistence;
  if (typeof getReactNativePersistence === 'function') {
    authInstance = initializeAuth(app, {
      persistence: getReactNativePersistence(actualStorage),
    });
  } else {
    authInstance = getAuth(app);
  }
} catch {
  authInstance = getAuth(app);
}

// Initialize Firestore
let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
    ignoreUndefinedProperties: true,
  });
} catch {
  firestoreInstance = getFirestore(app);
}

// Lazy-loaded Firebase Storage to avoid undici Node.js 24 sandbox deadlocks
let storageInstance: any = null;
export const getStorageInstance = (): any => {
  if (!storageInstance) {
    try {
      const { getStorage } = require('firebase/storage');
      storageInstance = getStorage(app);
    } catch {
      // fallback
    }
  }
  return storageInstance;
};

export const auth = authInstance;
export const db = firestoreInstance;
export const storage: any = new Proxy({} as any, {
  get: (_target, prop) => {
    const inst = getStorageInstance();
    return inst ? inst[prop] : undefined;
  },
});
// Lazy-loaded Firebase Functions to avoid undici Node.js 24 sandbox deadlocks
let functionsInstance: any = null;
export const getFunctionsInstance = (): any => {
  if (!functionsInstance) {
    try {
      const { getFunctions } = require('firebase/functions');
      functionsInstance = getFunctions(app, 'asia-south1');
    } catch {
      // fallback
    }
  }
  return functionsInstance;
};

export const functions: any = new Proxy({} as any, {
  get: (_target, prop) => {
    const inst = getFunctionsInstance();
    return inst ? inst[prop] : undefined;
  },
});

export default app;
