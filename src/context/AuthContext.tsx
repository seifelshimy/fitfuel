// Shared auth state (Seif Elshimy): who is signed in and whether they are the
// store owner. The root layout uses it to decide which screens exist.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppUser } from '@/models/user';
import { authRepository } from '@/services/authService';

type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: AuthStatus;
  user: AppUser | null;
  isAdmin: boolean;
  /** Set when Firebase could not be reached at start-up; shown on the login screen. */
  startupError: unknown;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (displayName: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [startupError, setStartupError] = useState<unknown>(null);

  useEffect(() => {
    const unsubscribe = authRepository.subscribe(
      (next) => {
        setUser(next);
        setStatus(next ? 'signedIn' : 'signedOut');
      },
      (error) => setStartupError(error),
    );
    return unsubscribe;
  }, []);

  const signIn = useCallback((email: string, password: string) => authRepository.signIn(email, password), []);
  const signUp = useCallback(
    (displayName: string, email: string, password: string) => authRepository.signUp(displayName, email, password),
    [],
  );
  const signOut = useCallback(() => authRepository.signOut(), []);
  const sendPasswordReset = useCallback((email: string) => authRepository.sendPasswordReset(email), []);

  const value = useMemo(
    () => ({ status, user, isAdmin: user?.role === 'admin', startupError, signIn, signUp, signOut, sendPasswordReset }),
    [status, user, startupError, signIn, signUp, signOut, sendPasswordReset],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
