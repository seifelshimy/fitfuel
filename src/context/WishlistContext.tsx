// Shared state (Seif Elshimy): the wishlist.
// Product details adds to it and the Wishlist tab reads it, so it lives
// above both screens in a Context (same pattern as Lab 02's favourites).
// Phase 2: saved on the phone with AsyncStorage, one list per account, so it
// survives closing the app. Guests who tap the heart are sent to Login first.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';

type WishlistValue = {
  wishlistIds: string[];
  toggleWishlist: (id: string) => void;
  isInWishlist: (id: string) => boolean;
};

const WishlistContext = createContext<WishlistValue | null>(null);

const storageKey = (uid: string) => `fitfuel:wishlist:${uid}`;

export function WishlistProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  // Load the signed-in user's saved list; a guest has an empty list.
  useEffect(() => {
    let cancelled = false;
    setWishlistIds([]);
    if (!uid) return;
    AsyncStorage.getItem(storageKey(uid))
      .then((raw) => {
        if (cancelled || !raw) return;
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setWishlistIds(parsed.filter((x): x is string => typeof x === 'string'));
      })
      .catch(() => {
        // A corrupt or unreadable list starts empty instead of crashing the app.
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  // Add the id if it is missing, remove it if it is already saved.
  // Always build a new array so React notices the change, then save it.
  const toggleWishlist = useCallback(
    (id: string) => {
      if (!uid) {
        router.push('/login');
        return;
      }
      setWishlistIds((current) => {
        const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
        AsyncStorage.setItem(storageKey(uid), JSON.stringify(next)).catch(() => {
          // Saving failed (storage full): the change still shows for this session.
        });
        return next;
      });
    },
    [uid],
  );

  const isInWishlist = (id: string) => wishlistIds.includes(id);

  return (
    <WishlistContext.Provider value={{ wishlistIds, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const value = useContext(WishlistContext);
  if (!value) throw new Error('useWishlist must be inside WishlistProvider');
  return value;
}
