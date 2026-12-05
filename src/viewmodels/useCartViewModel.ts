// Stack (cart) screen ViewModel (Saif Nasr, 242769): the shared cart, the promo
// code input and the Phase 2 combo bonus.
// Phase 2: the + / - steppers and promo actions give haptic feedback, and the
// haptics live here rather than in the screen so the view stays presentational.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useCart } from '@/context/CartContext';
import { FREE_DELIVERY_THRESHOLD } from '@/utils/cartPricing';
import { haptics } from '@/utils/haptics';

const MAX_PROMO_LENGTH = 20;

export function useCartViewModel() {
  const cart = useCart();
  const [promoInput, setPromoInputState] = useState('');

  // Phase 2: "Combo unlocked!" plays a success buzz ONCE, at the moment the
  // combo appears. The ref remembers the last combo so re-renders stay silent.
  const comboId = cart.totals.appliedCombo?.id ?? null;
  const lastComboId = useRef<string | null>(null);
  useEffect(() => {
    if (comboId && comboId !== lastComboId.current) {
      haptics.success();
    }
    lastComboId.current = comboId;
  }, [comboId]);

  const setPromoInput = useCallback((text: string) => {
    setPromoInputState(text.replace(/\s/g, '').toUpperCase().slice(0, MAX_PROMO_LENGTH));
  }, []);

  const submitPromo = useCallback(() => {
    if (cart.applyPromo(promoInput)) {
      haptics.success();
      setPromoInputState('');
    } else {
      haptics.error();
    }
  }, [cart, promoInput]);

  const clearPromo = useCallback(() => {
    haptics.tap();
    setPromoInputState('');
    cart.removePromo();
  }, [cart]);

  /** Quantity changes from the stepper. A light tap confirms the hit. */
  const increaseQuantity = useCallback(
    (itemId: string, currentQuantity: number) => {
      haptics.tap();
      cart.updateQuantity(itemId, currentQuantity + 1);
    },
    [cart],
  );

  const decreaseQuantity = useCallback(
    (itemId: string, currentQuantity: number) => {
      haptics.tap();
      cart.updateQuantity(itemId, currentQuantity - 1);
    },
    [cart],
  );

  const removeItem = useCallback(
    (itemId: string) => {
      haptics.error();
      cart.removeItem(itemId);
    },
    [cart],
  );

  return {
    ...cart,
    removeItem,
    isEmpty: !cart.isLoading && cart.items.length === 0,
    amountToFreeDelivery: Math.max(0, FREE_DELIVERY_THRESHOLD - cart.totals.subtotal),
    promoInput,
    setPromoInput,
    submitPromo,
    clearPromo,
    increaseQuantity,
    decreaseQuantity,
  };
}
