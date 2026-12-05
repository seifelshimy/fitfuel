// ViewModel for the Home screen (Ahmed Mohamed).
// Phase 2: loads the catalogue from Firestore and prepares everything the mockup shows:
// promo ticker, greeting, class + level badge, the "Today's fuel" protein gauge,
// category chips, the "Matches your build" loot grid and the one-tap "+" add to stack.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useFitnessProfile } from '@/context/FitnessProfileContext';
import { CATEGORIES, Category, Product } from '@/models/product';
import { Reminder } from '@/models/reminder';
import { productRepository } from '@/services/productService';
import { reminderRepository } from '@/services/reminderService';
import { haptics } from '@/utils/haptics';
import { classFor } from '@/utils/loot';
import { currentStreak, EMPTY_PROGRESS, levelFor, QuestProgress } from '@/utils/quests';
import { greetingFor, matchesBuild, maxQuantityFor, proteinFuel, stockBadge, tickerItems } from '@/utils/shopLabels';
import { useAsyncData } from './useAsyncData';
import { useRefreshOnFocus } from './useRefreshOnFocus';

export type CategoryFilter = Category | 'all';

const MAX_QUANTITY = 10;
const TOAST_MS = 2500;

export function useHomeViewModel() {
  const catalog = useAsyncData(() => productRepository.getAll(), []);
  const products = useMemo(() => catalog.data ?? [], [catalog.data]);
  const { user, status: authStatus } = useAuth();
  const { profile, targets } = useFitnessProfile();
  const { addItem, itemCount } = useCart();
  const uid = user?.uid ?? null;
  const isGuest = authStatus !== 'signedIn';

  // Daily quests feed the protein gauge and the level badge. Guests have none.
  const [quests, setQuests] = useState<{ reminders: Reminder[]; progress: QuestProgress }>({
    reminders: [],
    progress: EMPTY_PROGRESS,
  });
  const loadQuests = useCallback(async () => {
    if (!uid) {
      setQuests({ reminders: [], progress: EMPTY_PROGRESS });
      return;
    }
    try {
      const [reminders, progress] = await Promise.all([reminderRepository.getAll(uid), reminderRepository.getProgress(uid)]);
      setQuests({ reminders, progress });
    } catch {
      // The gauge is an extra; the shop still works without it.
    }
  }, [uid]);

  useEffect(() => {
    loadQuests();
  }, [loadQuests]);

  // Coming back to Home (after a quest, an order or a Control room edit) shows fresh data.
  useRefreshOnFocus(() => {
    catalog.refresh();
    loadQuests();
  });

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const showToast = (type: 'success' | 'error', text: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ type, text });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  };

  /** The "+" on a loot card: first flavor and size, one unit. */
  const quickAdd = (p: Product) => {
    if (stockBadge(p).level === 'out') {
      haptics.error();
      showToast('error', `${p.name} is sold out right now.`);
      return;
    }
    const flavor = p.flavors[0] ?? 'Unflavored';
    const size = p.sizes[0];
    haptics.tap();
    addItem({
      id: `${p.id}:${p.flavors[0] ?? 'unflavored'}:${size.label}`,
      productId: p.id,
      name: p.name,
      brand: p.brand,
      flavor,
      weight: size.label,
      price: size.price,
      stock: maxQuantityFor(p, MAX_QUANTITY),
      quantity: 1,
      category: p.category, // Saif (Phase 2): needed for the combo bonus
    });
    showToast('success', `Added ${p.name} (${flavor}, ${size.label}) to your stack.`);
  };

  const now = new Date();
  const ticker = useMemo(() => tickerItems(products), [products]);
  const build =useMemo(() => matchesBuild(products, profile?.goal), [products, profile?.goal]);
  const grid = useMemo(() => {
    if (category !== 'all') return products.filter((p) => p.category === category);
    return build.length > 0 ? build : [...products].sort((a, b) => b.rating - a.rating);
  }, [products, build, category]);

  const gridTitle =
    category !== 'all'
      ? (CATEGORIES.find((c) => c.id === category)?.label ?? 'Loot')
      : profile && build.length > 0
        ? 'Matches your build'
        : 'Featured loot';

  const fuel =
    !isGuest && targets
      ? proteinFuel(targets.proteinGrams, quests.reminders, quests.progress, products, now)
      : null;

  return {
    status: catalog.status,
    error: catalog.error,
    refreshing: catalog.refreshing,
    isEmpty: catalog.status === 'success' && products.length === 0,
    isGuest,
    hasProfile: !!profile,
    greeting: `${greetingFor(now)}, ${user?.displayName?.split(' ')[0] || 'player'}`,
    // Edited by Seif Elshimy (Phase 2): the badge also shows the Daily quests day streak.
    badge: `${classFor(profile?.goal).toUpperCase()} · LV ${levelFor(quests.progress.xp).level} · 🔥 ${currentStreak(quests.progress, now)}`,
    cartCount: itemCount,
    ticker,
    fuel,
    categories: CATEGORIES,
    category,
    setCategory,
    gridTitle,
    grid,
    quickAdd,
    toast,
    retry: catalog.reload,
    refresh: () => {
      catalog.refresh();
      loadQuests();
    },
  };
}
