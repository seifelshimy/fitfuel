// View: Home screen (Ahmed Mohamed).
// Phase 2, matches the GUI mockup: wordmark with Search and Stack buttons, promo ticker,
// greeting with class + level badge, "Today's fuel" protein gauge, category chips and
// the 2-column "Matches your build" loot grid with one-tap "+" add.
// Only renders what useHomeViewModel provides; no data logic lives here.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip } from '@/components/Chip';
import { LootGridCard } from '@/components/LootGridCard';
import { PixelBar } from '@/components/PixelBar';
import { PixelCard } from '@/components/PixelCard';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Product } from '@/models/product';
import { categoryAccent, colors, fonts, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';
import { useHomeViewModel } from '@/viewmodels/useHomeViewModel';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
type HomeVM = ReturnType<typeof useHomeViewModel>;

const GRID_GAP = spacing.md;

export default function HomeScreen() {
  const vm = useHomeViewModel();
  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((Math.min(width, 600) - spacing.lg * 2 - GRID_GAP) / 2);

  const openProduct = (p: Product) => router.push({ pathname: '/product/[id]', params: { id: p.id } });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.wordmark} accessibilityRole="header" accessibilityLabel="FitFuel">
          FIT<Text style={styles.wordmarkAccent}>FUEL</Text>
        </Text>
        <View style={styles.headerButtons}>
          <IconButton icon="search" label="Search products" onPress={() => router.push('/search')} />
          <IconButton
            icon="bag-handle-outline"
            label={`Your stack, ${vm.cartCount} ${vm.cartCount === 1 ? 'item' : 'items'}`}
            onPress={() => router.push('/cart')}
            badge={vm.cartCount}
          />
        </View>
      </View>

      {vm.ticker.length > 0 ? <PromoTicker items={vm.ticker} /> : null}

      {vm.status === 'loading' ? (
        <LoadingState message="Loading the store…" />
      ) : vm.status === 'error' ? (
        <ErrorState title="The gym's offline" message={vm.error ?? ''} onRetry={vm.retry} />
      ) : vm.isEmpty ? (
        <EmptyState
          icon="storefront-outline"
          title="No loot yet"
          message="The store owner hasn't added any products yet. Pull down or tap Refresh to check again."
          actionLabel="Refresh"
          onAction={vm.refresh}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.accent} />}
        >
          <View style={styles.greetRow}>
            <View style={styles.flex}>
              <Text style={styles.greeting}>{vm.isGuest ? 'Welcome, guest' : vm.greeting}</Text>
              <Text style={styles.title} accessibilityRole="header">
                Ready to level up?
              </Text>
            </View>
            {!vm.isGuest ? (
              <Pressable
                onPress={() => {
                  haptics.tap();
                  router.push('/profile');
                }}
                accessibilityRole="button"
                accessibilityLabel={`Your class and level: ${vm.badge}. Open fitness profile`}
                style={({ pressed }) => [styles.classBadge, pressed && styles.pressed]}
              >
                <Ionicons name="barbell" size={20} color={colors.violetSoft} />
                <Text style={styles.classText}>{vm.badge}</Text>
              </Pressable>
            ) : null}
          </View>

          <FuelCard vm={vm} />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipBar} contentContainerStyle={styles.chips}>
            <Chip label="All" selected={vm.category === 'all'} onPress={() => vm.setCategory('all')} />
            {vm.categories.map((c) => (
              <Chip
                key={c.id}
                label={c.label}
                color={categoryAccent[c.id]}
                selected={vm.category === c.id}
                onPress={() => vm.setCategory(c.id)}
              />
            ))}
          </ScrollView>

          <SectionHeader
            title={vm.gridTitle}
            actionLabel="See all"
            onAction={() =>
              router.push(vm.category === 'all' ? '/search' : { pathname: '/search', params: { category: vm.category } })
            }
          />
          {vm.grid.length === 0 ? (
            <Text style={typography.caption}>No items in this category yet.</Text>
          ) : (
            <View style={styles.grid}>
              {vm.grid.map((p) => (
                <LootGridCard
                  key={p.id}
                  product={p}
                  width={cardWidth}
                  onPress={() => openProduct(p)}
                  onQuickAdd={() => vm.quickAdd(p)}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {vm.toast ? (
        <View
          style={[styles.toast, vm.toast.type === 'error' ? styles.toastError : styles.toastOk]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Ionicons
            name={vm.toast.type === 'error' ? 'alert-circle' : 'checkmark-circle'}
            size={18}
            color={vm.toast.type === 'error' ? colors.danger : colors.success}
          />
          <Text style={styles.toastText}>{vm.toast.text}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function IconButton(props: { icon: IconName; label: string; onPress: () => void; badge?: number }) {
  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        props.onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      hitSlop={4}
      style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: colors.surfaceMuted }]}
    >
      <Ionicons name={props.icon} size={20} color={colors.ink} />
      {props.badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{props.badge > 99 ? '99+' : props.badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** "Today's fuel": protein from today's finished quests against the profile's target. */
function FuelCard({ vm }: { vm: HomeVM }) {
  const fuel = vm.fuel;
  const target = vm.isGuest ? '/login' : !vm.hasProfile ? '/profile' : '/reminders';
  const hint = vm.isGuest
    ? 'Log in to track your daily protein target.'
    : !vm.hasProfile
      ? 'Set up your fitness profile to get a protein target.'
      : (fuel?.message ?? '');

  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        router.push(target);
      }}
      accessibilityRole="button"
      accessibilityLabel={
        fuel && fuel.target > 0 ? `Today's fuel: ${fuel.eaten} of ${fuel.target} grams of protein. ${fuel.message}` : `Today's fuel. ${hint}`
      }
      style={({ pressed }) => [styles.fuelWrap, pressed && styles.pressed]}
    >
      <PixelCard>
        <View style={styles.fuelTop}>
          <Text style={styles.fuelTitle}>{"Today's fuel"}</Text>
          <Text style={typography.caption}>Protein target</Text>
        </View>
        {fuel && fuel.target > 0 ? (
          <Text style={styles.fuelNumbers}>
            <Text style={styles.fuelEaten}>{fuel.eaten}</Text>
            <Text style={styles.fuelTarget}>{`  / ${fuel.target} g`}</Text>
          </Text>
        ) : (
          <Text style={styles.fuelNumbers}>
            <Text style={styles.fuelEaten}>--</Text>
            <Text style={styles.fuelTarget}>{'  / -- g'}</Text>
          </Text>
        )}
        <PixelBar value={fuel?.fill ?? 0} segments={14} height={14} color={colors.accent} />
        <Text style={[typography.caption, styles.fuelHint]}>{hint}</Text>
      </PixelCard>
    </Pressable>
  );
}

/** Scrolling strip of deals and low-stock alerts, like an arcade marquee. */
function PromoTicker({ items }: { items: string[] }) {
  const text = items.join('  ◆  ') + '  ◆  ';
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (width === 0) return;
    x.setValue(0);
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: -width,
        duration: width * 25, // about 40 px per second
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [width, x]);

  return (
    <View style={styles.ticker} accessible accessibilityRole="text" accessibilityLabel={items.join('. ')}>
      <Animated.View style={[styles.tickerRow, { transform: [{ translateX: x }] }]}>
        {/* Two copies side by side so the loop has no gap. */}
        <Text style={styles.tickerText} numberOfLines={1} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {text}
        </Text>
        <Text style={styles.tickerText} numberOfLines={1}>
          {text}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  wordmark: { fontFamily: fonts.pixel, fontSize: 28, color: colors.ink, letterSpacing: 1 },
  wordmarkAccent: { color: colors.accent },
  headerButtons: { flexDirection: 'row', gap: spacing.sm },
  iconBtn: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.pixel, fontSize: 11, color: colors.accentInk },
  ticker: { backgroundColor: colors.accent, paddingVertical: 7, overflow: 'hidden' },
  tickerRow: { flexDirection: 'row', alignSelf: 'flex-start' },
  tickerText: { fontFamily: fonts.pixel, fontSize: 13, color: colors.accentInk, flexShrink: 0 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl * 2 },
  greetRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  greeting: { fontFamily: fonts.body, fontSize: 15, color: colors.muted },
  title: { ...typography.title, marginTop: 2 },
  classBadge: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderColor: colors.violet,
    backgroundColor: colors.surface,
  },
  classText: { fontFamily: fonts.pixelMedium, fontSize: 10, color: colors.violetSoft, letterSpacing: 0.5 },
  fuelWrap: { marginTop: spacing.lg },
  fuelTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  fuelTitle: { fontFamily: fonts.pixel, fontSize: 16, color: colors.ink },
  fuelNumbers: { marginTop: spacing.xs, marginBottom: spacing.sm },
  fuelEaten: { fontFamily: fonts.pixel, fontSize: 34, color: colors.accent },
  fuelTarget: { fontFamily: fonts.body, fontSize: 17, color: colors.inkSoft },
  fuelHint: { marginTop: spacing.sm, lineHeight: 18 },
  chipBar: { marginHorizontal: -spacing.lg, marginTop: spacing.lg, marginBottom: spacing.md },
  chips: { paddingHorizontal: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 2,
  },
  toastOk: { backgroundColor: colors.successSoft, borderColor: colors.success },
  toastError: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  toastText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
});
