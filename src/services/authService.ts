// Authentication repository (Seif Elshimy). Screens never call Firebase directly:
// they go through AuthContext, which uses this repository.
// Each account has a profile document users/{uid} in Firestore that holds its role.

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AppUser, UserRole } from '@/models/user';
import { getDb, getFirebaseAuth } from './firebase';

export interface AuthRepository {
  signUp(displayName: string, email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  /** Calls back with the signed-in user (with role) or null. Returns an unsubscribe function. */
  subscribe(callback: (user: AppUser | null) => void, onError: (error: unknown) => void): () => void;
}

// Reads the role from users/{uid}. A missing profile (e.g. an account made in the
// console) gets a customer profile. The app never writes "admin".
async function loadAppUser(user: User): Promise<AppUser> {
  const ref = doc(getDb(), 'users', user.uid);
  const snap = await getDoc(ref);
  let role: UserRole = 'customer';
  let displayName = user.displayName ?? '';
  if (snap.exists()) {
    const data = snap.data();
    role = data.role === 'admin' ? 'admin' : 'customer';
    displayName = typeof data.displayName === 'string' && data.displayName ? data.displayName : displayName;
  } else {
    await setDoc(ref, { displayName, email: user.email ?? '', role: 'customer', createdAt: serverTimestamp() });
  }
  return { uid: user.uid, email: user.email ?? '', displayName: displayName || 'Player', role };
}

class FirebaseAuthRepository implements AuthRepository {
  async signUp(displayName: string, email: string, password: string) {
    const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
    await updateProfile(cred.user, { displayName: displayName.trim() });
    await setDoc(doc(getDb(), 'users', cred.user.uid), {
      displayName: displayName.trim(),
      email: email.trim(),
      role: 'customer',
      createdAt: serverTimestamp(),
    });
  }

  async signIn(email: string, password: string) {
    await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
  }

  async signOut() {
    await firebaseSignOut(getFirebaseAuth());
  }

  async sendPasswordReset(email: string) {
    await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
  }

  subscribe(callback: (user: AppUser | null) => void, onError: (error: unknown) => void) {
    let auth;
    try {
      auth = getFirebaseAuth();
    } catch (error) {
      onError(error);
      callback(null);
      return () => {};
    }
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        callback(null);
        return;
      }
      loadAppUser(user).then(callback, (error) => {
        // Profile could not be read (e.g. offline): stay signed in as a customer.
        onError(error);
        callback({ uid: user.uid, email: user.email ?? '', displayName: user.displayName ?? 'Player', role: 'customer' });
      });
    });
  }
}

export const authRepository: AuthRepository = new FirebaseAuthRepository();
