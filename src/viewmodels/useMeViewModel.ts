// ViewModel for the Me hub (Seif Elshimy).
// The Me tab is the doorway to every screen that is not one of the 5 main tabs.
// It shows the player card (account name + class from the fitness profile, plus the
// day streak, level and XP bar from Daily quests), live
// counts for wishlist, active quests and orders, and Log out. The Control room
// row only exists for the store owner (admin role).

import { Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFitnessProfile } from '@/context/FitnessProfileContext';
import { useWishlist } from '@/context/WishlistContext';
import { getOrders } from '@/services/orderService';
import { reminderRepository } from '@/services/reminderService';
import { colors } from '@/theme';
import { friendlyAuthError } from '@/utils/authValidation';
import { classFor } from '@/utils/loot';
import { currentStreak, doneIdsToday, EMPTY_PROGRESS, levelFor, questsForDay, XP_PER_LEVEL } from '@/utils/quests';
import { useAsyncData } from './useAsyncData';
import { useRefreshOnFocus } from './useRefreshOnFocus';

export interface MeLink {
  key: string;
  title: string;
  subtitle: string;
  icon: string; // Ionicons name
  color: string;
  href: Href;
}

export interface MeSection {
  title: string;
  links: MeLink[];
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function useMeViewModel() {
  const { user, isAdmin, signOut, status } = useAuth();
  const { profile } = useFitnessProfile();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const { wishlistIds } = useWishlist();
  const reminders = useAsyncData(() => reminderRepository.getAll(user?.uid ?? 'guest'), [user?.uid]);
  const questProgress = useAsyncData(() => reminderRepository.getProgress(user?.uid ?? 'guest'), [user?.uid]);
  // Saif (Phase 2): orders are per signed-in user in Firestore, so pass the uid.
  const orders = useAsyncData(() => getOrders(user?.uid ?? ''), [user?.uid]);

  // Counts change on other screens, so reload them every time Me comes back into view.
  const refreshCounts = useCallback(() => {
    reminders.refresh();
    questProgress.refresh();
    orders.refresh();
  }, [reminders, questProgress, orders]);

  // Streak, level and XP from Daily quests, shown on the player card.
  const progress = questProgress.data ?? EMPTY_PROGRESS;
  const now = new Date();
  const streak = currentStreak(progress, now);
  const level = levelFor(progress.xp);
  // Today's quests and how many are claimed, for the player card bar.
  const dueToday = questsForDay(reminders.data ?? [], now);
  const doneIds = doneIdsToday(progress, now);
  const todayDone = dueToday.filter((r) => doneIds.includes(r.id)).length;
  useRefreshOnFocus(refreshCounts);

  // A count that failed to load shows a plain description instead of a wrong number.
  const activeQuests = reminders.data?.filter((r) => r.enabled).length;
  const orderCount = orders.data?.length;

  const sections: MeSection[] = [
    {
      title: 'Your build',
      links: [
        {
          key: 'profile',
          title: 'Fitness profile',
          subtitle: profile ? `${classFor(profile.goal)} · ${profile.weightKg} kg` : 'Set up your goal and body stats',
          icon: 'body-outline',
          color: colors.violet,
          href: '/profile',
        },
        {
          key: 'recommendations',
          title: 'Recommendations',
          subtitle: 'Supplements that match your build',
          icon: 'flame-outline',
          color: colors.warning,
          href: '/recommendations',
        },
      ],
    },
    {
      title: 'Your stuff',
      links: [
        {
          key: 'quests',
          title: 'Daily quests',
          subtitle:
            activeQuests === undefined
              ? 'Your supplement reminders'
              : `${plural(activeQuests, 'active quest')} · ${streak}-day streak`,
          icon: 'alarm-outline',
          color: colors.accent,
          href: '/reminders',
        },
        {
          key: 'wishlist',
          title: 'Wishlist',
          subtitle: `${plural(wishlistIds.length, 'saved item')}`,
          icon: 'heart-outline',
          color: colors.pink,
          href: '/wishlist',
        },
        {
          key: 'orders',
          title: 'Orders',
          subtitle: orderCount === undefined ? 'Track your deliveries' : `${plural(orderCount, 'order')}`,
          icon: 'receipt-outline',
          color: colors.success,
          href: '/orders',
        },
      ],
    },
  ];

  // Customers never see this section; the route itself is also protected.
  if (isAdmin) {
    sections.push({
      title: 'Store owner',
      links: [
        {
          key: 'admin',
          title: 'Control room',
          subtitle: 'Products, stock and order status',
          icon: 'terminal-outline',
          color: colors.gold,
          href: '/admin',
        },
      ],
    });
  }

  const logOut = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut(); // the root layout sends the user back to Login
    } catch (error) {
      setSignOutError(friendlyAuthError(error));
      setSigningOut(false);
    }
  };

  return {
    playerName: user?.displayName || profile?.fullName?.trim() || 'Player',
    email: user?.email ?? '',
    isGuest: status !== 'signedIn',
    isAdmin,
    logOut,
    signingOut,
    signOutError,
    playerClass: classFor(profile?.goal),
    hasProfile: profile !== null,
    streak,
    level: level.level,
    xp: progress.xp,
    levelProgress: level.progress,
    todayDone,
    todayTotal: dueToday.length,
    xpToNext: XP_PER_LEVEL - level.intoLevel,
    sections,
  };
}
