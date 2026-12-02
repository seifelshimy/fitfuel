// Shared helper (Seif Elshimy): guests can browse the shop, but buying and
// personal features need an account. requireLogin(action) runs the action for
// a signed-in user, and sends a guest to the Login screen instead.

import { router } from 'expo-router';
import { useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';

export function useRequireLogin() {
  const { status } = useAuth();
  const signedIn = status === 'signedIn';

  const requireLogin = useCallback(
    (action: () => void) => {
      if (signedIn) action();
      else router.push('/login');
    },
    [signedIn],
  );

  return { signedIn, requireLogin };
}
