// Screen 1 (Saif Nasr, 242769): the Stack — formerly "Cart".
// Items, quantity stepper, promo codes, the Phase 2 combo bonus and the summary.

import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartItemCard } from '@/components/CartItemCard';
import { PixelBar } from '@/components/PixelBar';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Tag } from '@/components/Tag';
import { colors, fonts, spacing, typography } from '@/theme';
import { FREE_DELIVERY_THRESHOLD } from '@/utils/cartPricing';
import { formatPrice } from '@/utils/format';
import { useCartViewModel } from '@/viewmodels/useCartViewModel';

export default function CartScreen() {
  const vm = useCartViewModel();

  if (vm.isLoading) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <LoadingState message="Loading your stack…" />
      </SafeAreaView>
    );
  }

  if (vm.error && vm.items.length === 0) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <ErrorState message={vm.error} onRetry={vm.reloadCart} />
      </SafeAreaView>
    );
  }

  if (vm.isEmpty) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <EmptyState
          icon="layers-outline"
          title="Your stack is empty"
          message="Add a few items and they’ll wait for you here."
          actionLabel="Browse the shop"
          onAction={() => router.navigate('/')}
        />
      </SafeAreaView>
    );
  }

  const { totals } = vm;
  // How close the stack is to free delivery, as a 0-1 value for the pixel bar.
  const freeDeliveryProgress = Math.min(1, totals.subtotal / FREE_DELIVERY_THRESHOLD);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={vm.items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <ScreenHeader
              title="Your stack"
              subtitle={`${vm.itemCount} ${vm.itemCount === 1 ? 'item' : 'items'} loaded`}
              showBack={false}
            />

            {totals.appliedCombo ? (
              <PixelCard borderColor={colors.gold} style={styles.comboCard}>
                <View style={styles.comboRow}>
                  <Ionicons name="sparkles" size={22} color={colors.gold} />
                  <View style={styles.flex}>
                    <Text style={styles.comboTitle}>{totals.appliedCombo.label}</Text>
                    <Text style={typography.caption}>{totals.appliedCombo.description}</Text>
                  </View>
                  <Tag label={`-${totals.appliedCombo.discountPercent}%`} color={colors.gold} />
                </View>
              </PixelCard>
            ) : (
              <PixelCard borderColor={colors.violet} style={styles.comboCard}>
                <View style={styles.comboRow}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.violetSoft} />
                  <Text style={[typography.caption, styles.flex]}>
                    Stack a protein and a creatine together to unlock 5% off.
                  </Text>
                </View>
              </PixelCard>
            )}

            {vm.error ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
                <Text style={styles.errorBannerText}>{vm.error}</Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <CartItemCard
            item={item}
            onIncrease={() => vm.increaseQuantity(item.id, item.quantity)}
            onDecrease={() => vm.decreaseQuantity(item.id, item.quantity)}
            onRemove={() => vm.removeItem(item.id)}
          />
        )}
        ListFooterComponent={
          <View style={styles.footer}>
            <PixelCard>
              <Text style={typography.subtitle}>Promo code</Text>
              {vm.appliedPromo ? (
                <View style={styles.appliedPromo}>
                  <Ionicons name="pricetag" size={18} color={colors.success} />
                  <View style={styles.flex}>
                    <Text style={styles.appliedPromoCode}>{vm.appliedPromo.code}</Text>
                    <Text style={typography.caption}>{vm.appliedPromo.description}</Text>
                  </View>
                  <Pressable
                    onPress={vm.clearPromo}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Remove promo code"
                  >
                    <Text style={styles.linkText}>Clear</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.promoRow}>
                  <TextInput
                    value={vm.promoInput}
                    onChangeText={vm.setPromoInput}
                    onSubmitEditing={vm.submitPromo}
                    placeholder="FITFUEL10 or GAINZ20"
                    placeholderTextColor={colors.muted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    returnKeyType="done"
                    accessibilityLabel="Promo code"
                    style={[styles.input, vm.promoError ? styles.inputError : null]}
                  />
                  <View style={styles.promoButton}>
                    <PrimaryButton
                      label="Apply"
                      onPress={vm.submitPromo}
                      disabled={vm.promoInput.length === 0}
                    />
                  </View>
                </View>
              )}
              {vm.promoError ? (
                <View style={styles.promoErrorRow}>
                  <Text style={styles.fieldError}>{vm.promoError}</Text>
                  {!vm.appliedPromo ? (
                    <Pressable onPress={vm.clearPromo} hitSlop={8} accessibilityRole="button">
                      <Text style={styles.linkText}>Clear</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </PixelCard>

            <PixelCard>
              <Text style={typography.subtitle}>Order summary</Text>
              <View style={styles.summaryBlock}>
                <SummaryRow label="Subtotal" value={formatPrice(totals.subtotal)} />
                {totals.discountAmount > 0 ? (
                  <SummaryRow
                    label={`Promo (${totals.appliedPromoCode})`}
                    value={`- ${formatPrice(totals.discountAmount)}`}
                    highlight
                  />
                ) : null}
                {totals.comboDiscountAmount > 0 ? (
                  <SummaryRow
                    label={`Combo bonus (${totals.appliedCombo?.discountPercent ?? 5}%)`}
                    value={`- ${formatPrice(totals.comboDiscountAmount)}`}
                    highlight
                  />
                ) : null}
                <SummaryRow
                  label="Delivery"
                  value={totals.deliveryFee === 0 ? 'Free' : formatPrice(totals.deliveryFee)}
                  highlight={totals.deliveryFee === 0}
                />
              </View>

              {vm.amountToFreeDelivery > 0 ? (
                <View style={styles.freeDelivery}>
                  <PixelBar
                    value={freeDeliveryProgress}
                    color={colors.violet}
                    accessibilityLabel="Progress towards free delivery"
                  />
                  <Text style={typography.caption}>
                    Add {formatPrice(vm.amountToFreeDelivery)} more for free delivery.
                  </Text>
                </View>
              ) : null}

              <View style={styles.divider} />
              <View style={styles.totalRow}>
                <Text style={typography.title}>Total</Text>
                <Text style={styles.totalValue}>{formatPrice(totals.total)}</Text>
              </View>
            </PixelCard>

            <PrimaryButton
              label="Continue to checkout"
              icon="arrow-forward"
              variant="accent"
              onPress={() => router.push('/checkout')}
            />
          </View>
        }
      />
    </SafeAreaView>
  );
}

function SummaryRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={typography.body}>{label}</Text>
      <Text style={[styles.summaryValue, highlight && styles.summaryValueHighlight]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  separator: { height: spacing.md },
  comboCard: { marginBottom: spacing.lg },
  comboRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  comboTitle: { fontFamily: fonts.pixel, fontSize: 16, color: colors.gold },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderWidth: 2,
    borderColor: colors.danger,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorBannerText: { flex: 1, color: colors.danger, fontFamily: fonts.bodyMedium, fontSize: 13 },
  footer: { gap: spacing.lg, marginTop: spacing.xl },
  promoRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  input: {
    flex: 1,
    minHeight: 50,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.ink,
    letterSpacing: 0.5,
  },
  inputError: { borderColor: colors.danger },
  promoButton: { minWidth: 96 },
  promoErrorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  fieldError: { flex: 1, color: colors.danger, fontFamily: fonts.bodyMedium, fontSize: 13 },
  appliedPromo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.successSoft,
    borderWidth: 2,
    borderColor: colors.success,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  appliedPromoCode: { fontFamily: fonts.pixel, fontSize: 15, color: colors.success, letterSpacing: 0.5 },
  linkText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.accent },
  summaryBlock: { gap: spacing.sm, marginTop: spacing.md },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryValue: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  summaryValueHighlight: { color: colors.success },
  freeDelivery: { gap: spacing.xs, marginTop: spacing.md },
  divider: { height: 2, backgroundColor: colors.border, marginVertical: spacing.md },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalValue: { fontFamily: fonts.pixel, fontSize: 24, color: colors.gold },
});
