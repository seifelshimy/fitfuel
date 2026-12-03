// View: Product details screen (Ahmed Mohamed).
// Phase 2, matches the GUI mockup: back / Share / wishlist bar with "Item 03 of 14",
// glowing item slot, rarity + "Matches your build" + stock tags, live stock bar,
// size boxes, colour-coded item stats and the "Add to stack" footer.
// Logic is in useProductDetailsViewModel.

import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip } from '@/components/Chip';
import { PixelBar } from '@/components/PixelBar';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ProductThumb } from '@/components/ProductThumb';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { Tag } from '@/components/Tag';
import { GOALS } from '@/models/product';
import { categoryAccent, colors, fonts, spacing, typography } from '@/theme';
import { formatPrice, formatReviewCount } from '@/utils/format';
import { haptics } from '@/utils/haptics';
import { useProductDetailsViewModel } from '@/viewmodels/useProductDetailsViewModel';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

// Stat bar colours from the mockup: protein lime, sugar pink, the rest violet.
const STAT_COLOR: Record<string, string> = { Protein: colors.accent, Sugar: colors.danger };

function goBack() {
  haptics.tap();
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useProductDetailsViewModel(id);
  const p = vm.product;

  const topBar = (
    <View style={styles.topBar}>
      <SquareButton icon="chevron-back" label="Go back" onPress={goBack} />
      <Text style={styles.position} numberOfLines={1}>
        {vm.position ?? ''}
      </Text>
      {p ? (
        <View style={styles.topActions}>
          <SquareButton icon="share-social-outline" label={`Share ${p.name}`} onPress={vm.share} color={colors.accent} />
          <SquareButton
            icon={vm.isSaved ? 'heart' : 'heart-outline'}
            label={vm.isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            onPress={vm.toggleSaved}
            color={colors.danger}
            active={vm.isSaved}
          />
        </View>
      ) : null}
    </View>
  );

  if (vm.status === 'loading' || vm.status === 'error' || !p) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        {topBar}
        {vm.status === 'loading' ? (
          <LoadingState message="Loading item…" />
        ) : (
          <ErrorState message={vm.error ?? 'This item could not be loaded.'} onRetry={vm.retry} />
        )}
      </SafeAreaView>
    );
  }

  const accent = categoryAccent[p.category] ?? colors.violet;
  const goalLabels = GOALS.filter((g) => p.goals.includes(g.id)).map((g) => g.label);
  const stockColor = vm.stockLevel === 'out' ? colors.danger : colors.warning;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      {topBar}
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.glow, { backgroundColor: accent }]} />
          <ProductThumb product={p} size={200} />
        </View>

        <View style={styles.tags}>
          <Tag label={`${vm.rarity} · ${p.category.toUpperCase()}`} color={accent} />
          {vm.matchesBuild ? <Tag label="Matches your build" variant="outline" color={colors.accent} /> : null}
          {vm.stockLabel ? <Tag label={vm.stockLabel} color={stockColor} /> : null}
        </View>

        <Text style={[typography.display, styles.name]}>{p.name}</Text>

        {vm.stockLevel !== 'ok' ? (
          <View style={styles.stockBox}>
            <PixelBar
              value={vm.stockFill}
              segments={10}
              height={8}
              color={stockColor}
              accessibilityLabel={vm.stockLabel ?? 'Stock'}
            />
            <Text style={[styles.stockHint, { color: stockColor }]}>Stock set live from the Control room</Text>
          </View>
        ) : null}

        <Pressable
          onPress={() => router.push(`/review/${p.id}`)}
          accessibilityRole="link"
          accessibilityLabel={`${p.brand}. Rated ${p.rating.toFixed(1)} from ${formatReviewCount(p.reviewCount)}. Open reviews`}
          style={styles.metaRow}
        >
          <Text style={styles.brand}>{p.brand}</Text>
          <Text style={styles.dot}>·</Text>
          <Stars value={p.rating} />
          <Text style={styles.rating}>
            {p.rating.toFixed(1)} <Text style={styles.reviews}>({formatReviewCount(p.reviewCount)})</Text>
          </Text>
        </Pressable>

        <View style={styles.sizes}>
          {p.sizes.map((s, i) => {
            const selected = vm.sizeIndex === i;
            return (
              <Pressable
                key={`${s.label}-${i}`}
                onPress={() => {
                  haptics.select();
                  vm.setSizeIndex(i);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${s.label}, ${formatPrice(s.price)}`}
                style={[styles.sizeBox, selected && styles.sizeSelected]}
              >
                <Text style={[styles.sizeLabel, selected && { color: colors.accent }]}>{s.label}</Text>
                <Text style={styles.sizePrice}>{formatPrice(s.price)}</Text>
              </Pressable>
            );
          })}
        </View>

        {p.flavors.length > 0 ? (
          <View style={styles.block}>
            <Text style={typography.label}>Flavor</Text>
            <View style={styles.chips}>
              {p.flavors.map((f) => (
                <Chip key={f} label={f} selected={vm.flavor === f} onPress={() => vm.setFlavor(f)} />
              ))}
            </View>
          </View>
        ) : null}

        <PixelCard style={styles.block}>
          <View style={styles.statsHead}>
            <Text style={styles.statsTitle}>Item stats</Text>
            <Text style={typography.caption}>per {p.nutrition.servingSize || 'serving'}</Text>
          </View>
          {vm.stats.map((s) => (
            <View key={s.label} style={styles.statRow}>
              <Text style={styles.statLabel}>{s.label}</Text>
              <View style={styles.flex}>
                <PixelBar
                  value={s.fill}
                  segments={10}
                  height={10}
                  color={STAT_COLOR[s.label] ?? colors.violet}
                  accessibilityLabel={`${s.label} ${s.value}`}
                />
              </View>
              <Text style={styles.statValue}>{s.value}</Text>
            </View>
          ))}
        </PixelCard>

        <View style={styles.block}>
          <Text style={typography.label}>About this item</Text>
          <Text style={[typography.body, styles.paragraph]}>{p.description || 'No description yet.'}</Text>
          {goalLabels.length > 0 ? (
            <View style={styles.goalRow}>
              {goalLabels.map((g) => (
                <Tag key={g} label={g.toUpperCase()} variant="outline" color={colors.violetSoft} />
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.footer}>
        {vm.feedback ? (
          <View
            style={[styles.feedback, vm.feedback.type === 'error' ? styles.feedbackError : styles.feedbackOk]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <Ionicons
              name={vm.feedback.type === 'error' ? 'alert-circle' : 'checkmark-circle'}
              size={16}
              color={vm.feedback.type === 'error' ? colors.danger : colors.success}
            />
            <Text style={styles.feedbackText}>{vm.feedback.text}</Text>
          </View>
        ) : null}
        <View style={styles.footerRow}>
          <Text style={styles.price} accessibilityLabel={`Price ${formatPrice(vm.price)}`}>
            {formatPrice(vm.price)}
          </Text>
          <View style={styles.flex}>
            <PrimaryButton
              label={vm.soldOut ? 'Sold out' : 'Add to stack'}
              icon={vm.soldOut ? undefined : 'add'}
              onPress={vm.addToCart}
              disabled={vm.soldOut}
            />
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

function SquareButton(props: { icon: IconName; label: string; onPress: () => void; color?: string; active?: boolean }) {
  const color = props.color ?? colors.ink;
  return (
    <Pressable
      onPress={props.onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      style={({ pressed }) => [
        styles.square,
        props.color ? { borderColor: color } : null,
        (pressed || props.active) && { backgroundColor: colors.surfaceMuted },
      ]}
    >
      <Ionicons name={props.icon} size={20} color={props.color ? color : colors.ink} />
    </Pressable>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <View style={styles.stars} accessible={false}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={value >= i - 0.25 ? 'star' : value >= i - 0.75 ? 'star-half' : 'star-outline'}
          size={13}
          color={colors.star}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  position: { flex: 1, textAlign: 'center', fontFamily: fonts.pixelMedium, fontSize: 13, color: colors.muted },
  topActions: { flexDirection: 'row', gap: spacing.sm },
  square: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', justifyContent: 'center', height: 250 },
  glow: { position: 'absolute', width: 230, height: 230, borderRadius: 115, opacity: 0.12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  name: { marginTop: spacing.md },
  stockBox: { marginTop: spacing.sm, gap: spacing.xs },
  stockHint: { fontFamily: fonts.bodyMedium, fontSize: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  brand: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.inkSoft },
  dot: { color: colors.muted },
  stars: { flexDirection: 'row', gap: 1 },
  rating: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.inkSoft },
  reviews: { fontFamily: fonts.body, color: colors.muted, textDecorationLine: 'underline' },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.lg },
  sizeBox: {
    flexGrow: 1,
    flexBasis: '40%',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sizeSelected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  sizeLabel: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  sizePrice: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  block: { marginTop: spacing.xl },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.sm },
  statsHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.sm },
  statsTitle: { fontFamily: fonts.pixel, fontSize: 16, color: colors.ink },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 5 },
  statLabel: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, width: 64 },
  statValue: { fontFamily: fonts.pixelMedium, fontSize: 13, color: colors.ink, width: 48, textAlign: 'right' },
  paragraph: { marginTop: spacing.sm },
  goalRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingBottom: spacing.md },
  price: { fontFamily: fonts.pixel, fontSize: 22, color: colors.gold },
  feedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 2,
    marginBottom: spacing.md,
  },
  feedbackError: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  feedbackOk: { backgroundColor: colors.successSoft, borderColor: colors.success },
  feedbackText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
});
