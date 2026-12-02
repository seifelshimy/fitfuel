// ViewModel for the Me hub (Seif Elshimy).
// The Me tab is the doorway to every screen that is not one of the 5 main tabs.
// It shows the player card (name + class from the fitness profile) and live
// counts for wishlist, active quests and orders.

import { Href } from 'expo-router';
import { useCallback } from 'react';
import { useFitnessProfile } from '@/context/FitnessProfileContext';
import { useWishlist } from '@/context/WishlistContext';
import { getOrders } from '@/services/orderService';
import { reminderRepository } from '@/services/reminderService';
import { colors } from '@/theme';
import { classFor } from '@/utils/loot';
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
  const { profile } = useFitnessProfile();
  const { wishlistIds } = useWishlist();
  const reminders = useAsyncData(() => reminderRepository.getAll(), []);
  const orders = useAsyncData(() => getOrders(), []);

  // Counts change on other screens, so reload them every time Me comes back into view.
  const refreshCounts = useCallback(() => {
    reminders.refresh();
    orders.refresh();
  }, [reminders, orders]);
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
          subtitle: activeQuests === undefined ? 'Your supplement reminders' : `${plural(activeQuests, 'active quest')}`,
          icon: 'alarm-outline',
          color: colors.accent,
          href: '/reminders',
        },
        {
          key: 'wishlist',
          title: 'Wishlist',
          subtitle: `${plural(wishlistIds.length, 'saved item')}`,
          icon: 'heart-outline',
          color: '#FF5FA2',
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
    {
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
    },
  ];

  return {
    playerName: profile?.fullName?.trim() || 'Player',
    playerClass: classFor(profile?.goal),
    hasProfile: profile !== null,
    sections,
  };
}
