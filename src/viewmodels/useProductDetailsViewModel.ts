// ViewModel for the Product details screen (Ahmed Mohamed).
// Holds the chosen flavor and size and validates the selection before it goes to the stack.
// Phase 2: the product comes from Firestore; the "Only X left" / SOLD OUT badge and stock
// bar follow the owner's stock count; "Matches your build" uses the fitness profile;
// "Add to stack" gives a haptic tap; the Share button opens the phone's share sheet
// (inter-app communication with React Native's Share API).

import * as Linking from 'expo-linking';
import { useEffect, useMemo, useState } from 'react';
import { Share } from 'react-native';
import { useCart } from '@/context/CartContext';
import { useFitnessProfile } from '@/context/FitnessProfileContext';
import { useWishlist } from '@/context/WishlistContext';
import { productRepository } from '@/services/productService';
import { haptics } from '@/utils/haptics';
import { detailStats, rarityFor } from '@/utils/loot';
import { maxQuantityFor, productGoalFor, shareMessage, stockBadge, stockFill } from '@/utils/shopLabels';
import { useAsyncData } from './useAsyncData';

export const MAX_QUANTITY = 10;

export function useProductDetailsViewModel(id: string | undefined) {
  const product = useAsyncData(() => {
    if (!id) return Promise.reject(new Error('No product was selected.'));
    return productRepository.getById(id);
  }, [id]);
  // Only used for the "Item 03 of 14" counter; the screen works without it.
  const catalog = useAsyncData(() => productRepository.getAll(), []);

  const [flavor, setFlavor] = useState<string | null>(null);
  const [sizeIndex, setSizeIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const { addItem } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { profile } = useFitnessProfile();

  // Pick sensible defaults as soon as the product arrives.
  useEffect(() => {
    if (product.data) {
      setFlavor(product.data.flavors[0] ?? null);
      setSizeIndex(0);
      setFeedback(null);
    }
  }, [product.data]);

  const p = product.data;
  const size = p?.sizes[sizeIndex] ?? null;
  const badge = p ? stockBadge(p) : null;
  const soldOut = badge?.level === 'out';

  const position = useMemo(() => {
    const list = catalog.data ?? [];
    const index = list.findIndex((x) => x.id === id);
    if (index === -1) return null;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `Item ${pad(index + 1)} of ${pad(list.length)}`;
  }, [catalog.data, id]);

  // Any change to the selection clears the old message.
  const select = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setFeedback(null);
  };

  /** Checks the selection before it can go to the stack. Returns an error or null. */
  const validateSelection = (): string | null => {
    if (!p) return 'The item is still loading.';
    if (soldOut) return 'This item is sold out right now.';
    if (p.flavors.length > 0 && !flavor) return 'Please choose a flavor.';
    if (!size) return 'Please choose a size.';
    return null;
  };

  const addToCart = () => {
    const error = validateSelection();
    if (error) {
      haptics.error();
      setFeedback({ type: 'error', text: error });
      return;
    }
    addItem({
      id: `${p!.id}:${flavor ?? 'unflavored'}:${size!.label}`,
      productId: p!.id,
      name: p!.name,
      brand: p!.brand,
      flavor: flavor ?? 'Unflavored',
      weight: size!.label,
      price: size!.price,
      stock: maxQuantityFor(p!, MAX_QUANTITY), // the stack never lets you add more than is left
      quantity: 1,
      category: p!.category, // Saif (Phase 2): needed for the combo bonus
    });
    haptics.success();
    setFeedback({
      type: 'success',
      text: `Added ${p!.name} (${flavor ?? 'unflavored'}, ${size!.label}) to your stack.`,
    });
  };

  /** Opens the phone's share sheet (WhatsApp, Instagram, Messages…) with a link back to this item. */
  const share = async () => {
    if (!p) return;
    haptics.tap();
    const link = Linking.createURL(`/product/${p.id}`);
    try {
      await Share.share({ title: p.name, message: shareMessage(p, link), url: link });
    } catch {
      setFeedback({ type: 'error', text: "Sharing isn't available on this device." });
    }
  };

  return {
    status: product.status,
    error: product.error,
    product: p,
    position,
    rarity: p ? rarityFor(p.category) : '',
    matchesBuild: !!(p && profile && p.goals.includes(productGoalFor(profile.goal))),
    stats: p ? detailStats(p.nutrition) : [],
    stockLabel: badge?.label ?? null,
    stockLevel: badge?.level ?? 'ok',
    stockFill: p ? stockFill(p) : 1,
    soldOut,
    flavor,
    setFlavor: select(setFlavor),
    sizeIndex,
    setSizeIndex: select(setSizeIndex),
    price: size?.price ?? 0,
    addToCart,
    share,
    isSaved: p ? isInWishlist(p.id) : false,
    toggleSaved: () => {
      if (!p) return;
      haptics.select();
      toggleWishlist(p.id);
    },
    feedback,
    retry: product.reload,
  };
}
