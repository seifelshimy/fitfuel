// Firebase connection shared by the whole app (Phase 2, Seif Elshimy).
// The config comes from .env (EXPO_PUBLIC_FIREBASE_*), never from the code, so no
// keys are committed. Everyone imports getDb() for Firestore; the auth service
// uses getFirebaseAuth().
//
// Both are created lazily: if .env is missing, the app still starts and the
// login screen shows a clear message instead of crashing.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { Auth, getAuth, initializeAuth, Persistence } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

export class FirebaseNotConfiguredError extends Error {
  constructor() {
    super('The app is not connected to Firebase yet. Add the EXPO_PUBLIC_FIREBASE_* values to .env and restart Expo.');
    this.name = 'FirebaseNotConfiguredError';
  }
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured) throw new FirebaseNotConfiguredError();
  if (!app) app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return app;
}

// On a phone, Firebase must be told to keep the login in AsyncStorage, otherwise
// the user is logged out every time the app restarts. The web keeps it by itself.
// getReactNativePersistence only exists in Firebase's React Native build, so it
// is read at runtime instead of through the (web) TypeScript types.
export function getFirebaseAuth(): Auth {
  if (auth) return auth;
  const firebaseApp = getFirebaseApp();
  if (Platform.OS === 'web') {
    auth = getAuth(firebaseApp);
  } else {
    const rn = FirebaseAuth as unknown as { getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence };
    try {
      auth = rn.getReactNativePersistence
        ? initializeAuth(firebaseApp, { persistence: rn.getReactNativePersistence(AsyncStorage) })
        : getAuth(firebaseApp);
    } catch {
      auth = getAuth(firebaseApp); // already initialised (e.g. after a fast refresh)
    }
  }
  return auth;
}

/** Cloud Firestore. Throws FirebaseNotConfiguredError if .env is missing. */
export function getDb(): Firestore {
  if (!db) db = getFirestore(getFirebaseApp());
  return db;
}
