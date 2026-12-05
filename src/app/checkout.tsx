// Screen 2 (Saif Nasr, 242769): Checkout.
// Phase 2: the delivery address is TYPED field by field — there is no latitude
// or longitude to enter. The city / area is picked from a list, "Use my current
// location" fills City and Street from GPS, and "Find on map" sends the typed
// address to Google Geocoding and shows the pin under the fields. Card payments
// use a full test-mode card form (name, number, expiry, CVV) with the card type
// shown while typing; only the brand + last 4 digits are kept in the order.

import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip } from '@/components/Chip';
import { DeliveryMap, isNativeMapSupported } from '@/components/DeliveryMap';
import { FormField } from '@/components/FormField';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState, LoadingState } from '@/components/StateViews';
import { Tag } from '@/components/Tag';
import type { PaymentMethod } from '@/models/order';
import { colors, fonts, spacing, typography } from '@/theme';
import { TEST_CARD_DECLINE, TEST_CARD_SUCCESS, formatCardNumber } from '@/utils/checkoutValidation';
import { formatPrice } from '@/utils/format';
import { useCheckoutViewModel } from '@/viewmodels/useCheckoutViewModel';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const PAYMENT_OPTIONS: { method: PaymentMethod; title: string; subtitle: string; icon: IconName }[] = [
  { method: 'cod', title: 'Cash on delivery', subtitle: 'Pay the courier when it arrives', icon: 'cash-outline' },
  { method: 'stripe_card', title: 'Card (test mode)', subtitle: 'Pay now with a test card', icon: 'card-outline' },
];

// Guarded by both checks so web never touches react-native-maps.
const showNativeMap = Platform.OS !== 'web' && isNativeMapSupported;

export default function CheckoutScreen() {
  const vm = useCheckoutViewModel();
  const errors = vm.validationErrors;

  if (vm.isCartLoading) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        {/* ScreenHeader is the header here, so hide the navigator's own one (same as Product details). */}
        <Stack.Screen options={{ headerShown: false }} />
        <LoadingState message="Preparing checkout…" />
      </SafeAreaView>
    );
  }

  if (vm.isCartEmpty) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        {/* ScreenHeader is the header here, so hide the navigator's own one (same as Product details). */}
        <Stack.Screen options={{ headerShown: false }} />
        <EmptyState
          icon="layers-outline"
          title="Nothing to check out"
          message="Your stack is empty. Add a product before checking out."
          actionLabel="Back to the stack"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ScreenHeader title="Checkout" subtitle="Delivery, details and payment" />

          {/* ---------------- Delivery address ---------------- */}
          <Section title="Delivery address" icon="location-outline">
            <Text style={typography.label}>City / area</Text>
            <View style={styles.presetRow}>
              {vm.cities.map((city) => (
                <Chip
                  key={city}
                  label={city}
                  selected={vm.address.city === city}
                  onPress={() => vm.selectCity(city)}
                />
              ))}
            </View>
            {errors.city ? (
              <View style={styles.cityError}>
                <Ionicons name="alert-circle" size={14} color={colors.danger} />
                <Text style={[styles.fieldError, styles.flex]}>{errors.city}</Text>
              </View>
            ) : null}

            <FormField
              label="Street address"
              value={vm.address.street}
              onChangeText={(text) => vm.setAddressField('street', text)}
              placeholder="e.g. South 90th Street"
              maxLength={120}
              error={errors.street}
            />
            <FormField
              label="Building number"
              value={vm.address.building}
              onChangeText={(text) => vm.setAddressField('building', text)}
              placeholder="12"
              maxLength={10}
              error={errors.building}
            />
            <View style={styles.twoColumn}>
              <View style={styles.flex}>
                <FormField
                  label="Floor (optional)"
                  value={vm.address.floor}
                  onChangeText={(text) => vm.setAddressField('floor', text)}
                  placeholder="3"
                  keyboardType="number-pad"
                  maxLength={2}
                  error={errors.floor}
                />
              </View>
              <View style={styles.flex}>
                <FormField
                  label="Apartment (optional)"
                  value={vm.address.apartment}
                  onChangeText={(text) => vm.setAddressField('apartment', text)}
                  placeholder="8"
                  maxLength={10}
                  error={errors.apartment}
                />
              </View>
            </View>
            <FormField
              label="Landmark / delivery notes (optional)"
              value={vm.address.landmark}
              onChangeText={(text) => vm.setAddressField('landmark', text)}
              placeholder="Next to the pharmacy, ring twice."
              multiline
              maxLength={200}
              error={errors.landmark}
            />

            <View style={styles.addressActions}>
              <View>
                <PrimaryButton
                  label="Use my current location"
                  icon="navigate-outline"
                  variant="secondary"
                  onPress={vm.fillFromCurrentLocation}
                  disabled={vm.isLocating}
                />
              </View>
              <View>
                <PrimaryButton
                  label={vm.isLocating ? 'Looking…' : 'Find on map'}
                  icon="map-outline"
                  variant="secondary"
                  onPress={vm.checkAddressOnMap}
                  disabled={vm.isLocating}
                />
              </View>
            </View>

            {vm.resolvedLocation ? (
              <View style={styles.resolvedRow}>
                {vm.isLocating ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                )}
                <View style={styles.flex}>
                  <Text style={typography.label}>Pin on the map</Text>
                  <Text style={[typography.body, styles.resolvedText]}>
                    {vm.resolvedLocation.formattedAddress}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* The pin is shown on the map under the fields (phones only; web has no native map). */}
            {showNativeMap ? (
              <View style={styles.mapWrap}>
                <DeliveryMap
                  coordinate={vm.resolvedLocation}
                  fallbackCenter={vm.mapCenter}
                  onSelectCoordinate={vm.movePin}
                />
              </View>
            ) : null}

            {vm.locationNotice ? <Text style={styles.notice}>{vm.locationNotice}</Text> : null}
            {!vm.hasGoogleMapsKey ? (
              <Text style={styles.notice}>
                No Google Maps key in .env yet, so the map lookup falls back to the device geocoder.
              </Text>
            ) : null}
          </Section>

          {/* ---------------- Recipient ---------------- */}
          <Section title="Recipient" icon="person-outline">
            <FormField
              label="Full name"
              value={vm.fullName}
              onChangeText={vm.setFullName}
              placeholder="e.g. Saif Nasr"
              autoCapitalize="words"
              textContentType="name"
              error={errors.fullName}
            />
            <FormField
              label="Mobile number"
              value={vm.phone}
              onChangeText={vm.setPhone}
              placeholder="01012345678"
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              error={errors.phone}
            />
          </Section>

          {/* ---------------- Payment ---------------- */}
          <Section title="Payment" icon="wallet-outline">
            {PAYMENT_OPTIONS.map((option) => {
              const selected = vm.paymentMethod === option.method;
              return (
                <Pressable
                  key={option.method}
                  onPress={() => vm.setPaymentMethod(option.method)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={({ pressed }) => [
                    styles.paymentOption,
                    selected && styles.paymentOptionSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons name={option.icon} size={22} color={selected ? colors.accent : colors.inkSoft} />
                  <View style={styles.flex}>
                    <Text style={typography.subtitle}>{option.title}</Text>
                    <Text style={typography.caption}>{option.subtitle}</Text>
                  </View>
                  <Ionicons
                    name={selected ? 'radio-button-on' : 'radio-button-off'}
                    size={22}
                    color={selected ? colors.accent : colors.muted}
                  />
                </Pressable>
              );
            })}

            {vm.paymentMethod === 'stripe_card' ? (
              <PixelCard borderColor={colors.violet}>
                <View style={styles.testBanner}>
                  <Tag label="TEST MODE" color={colors.violetSoft} />
                  <Text style={[typography.caption, styles.flex]}>Test mode: no real money is charged.</Text>
                </View>

                <FormField
                  label="Name on card"
                  value={vm.card.cardholderName}
                  onChangeText={(text) => vm.setCardField('cardholderName', text)}
                  placeholder="SAIF NASR"
                  autoCapitalize="characters"
                  maxLength={60}
                  error={errors.cardholderName}
                />
                <FormField
                  label="Card number"
                  value={vm.cardNumberDisplay}
                  onChangeText={(text) => vm.setCardField('number', text)}
                  placeholder={formatCardNumber(TEST_CARD_SUCCESS)}
                  keyboardType="number-pad"
                  error={errors.cardNumber}
                />
                {vm.cardBrandLabel ? (
                  <View style={styles.brandRow}>
                    <Ionicons name="card-outline" size={16} color={colors.violetSoft} />
                    <Tag label={vm.cardBrandLabel.toUpperCase()} color={colors.violetSoft} />
                  </View>
                ) : null}
                <View style={styles.twoColumn}>
                  <View style={styles.flex}>
                    <FormField
                      label="Expiry"
                      value={vm.expiryDisplay}
                      onChangeText={(text) => vm.setCardField('expiry', text)}
                      placeholder="MM/YY"
                      keyboardType="number-pad"
                      error={errors.expiry}
                    />
                  </View>
                  <View style={styles.flex}>
                    <FormField
                      label="CVV"
                      value={vm.card.cvc}
                      onChangeText={(text) => vm.setCardField('cvc', text)}
                      placeholder={vm.cvvLength === 4 ? '1234' : '123'}
                      keyboardType="number-pad"
                      secureTextEntry
                      error={errors.cvc}
                    />
                  </View>
                </View>

                <Text style={[typography.caption, styles.testHint]}>
                  {formatCardNumber(TEST_CARD_SUCCESS)} is approved. {formatCardNumber(TEST_CARD_DECLINE)} is declined.
                </Text>
              </PixelCard>
            ) : null}
          </Section>

          {/* ---------------- Summary ---------------- */}
          <PixelCard>
            <Text style={typography.subtitle}>Order summary</Text>
            <View style={styles.summaryBlock}>
              <SummaryRow
                label={`${vm.items.length} ${vm.items.length === 1 ? 'product' : 'products'}`}
                value={formatPrice(vm.totals.subtotal)}
              />
              {vm.totals.discountAmount > 0 ? (
                <SummaryRow
                  label={`Promo (${vm.totals.appliedPromoCode})`}
                  value={`- ${formatPrice(vm.totals.discountAmount)}`}
                  highlight
                />
              ) : null}
              {vm.totals.comboDiscountAmount > 0 ? (
                <SummaryRow
                  label={`Combo bonus (${vm.totals.appliedCombo?.discountPercent ?? 5}%)`}
                  value={`- ${formatPrice(vm.totals.comboDiscountAmount)}`}
                  highlight
                />
              ) : null}
              <SummaryRow
                label="Delivery"
                value={vm.totals.deliveryFee === 0 ? 'Free' : formatPrice(vm.totals.deliveryFee)}
                highlight={vm.totals.deliveryFee === 0}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.totalRow}>
              <Text style={typography.title}>Total</Text>
              <Text style={styles.totalValue}>{formatPrice(vm.totals.total)}</Text>
            </View>
          </PixelCard>

          {errors.cart ? <Text style={styles.fieldError}>{errors.cart}</Text> : null}
          {vm.error ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.errorBannerText}>{vm.error}</Text>
            </View>
          ) : null}

          <PrimaryButton
            label={
              vm.isSubmitting
                ? vm.paymentMethod === 'stripe_card'
                  ? 'Processing payment…'
                  : 'Placing order…'
                : `Confirm order · ${formatPrice(vm.totals.total)}`
            }
            icon="checkmark-circle-outline"
            variant="accent"
            onPress={vm.submitOrder}
            disabled={vm.isSubmitting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Section({ title, icon, children }: { title: string; icon: IconName; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={18} color={colors.accent} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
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
  content: { padding: spacing.lg, paddingBottom: spacing.xxl * 2, gap: spacing.xl },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { ...typography.title, fontSize: 19 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  twoColumn: { flexDirection: 'row', gap: spacing.md },
  addressActions: { gap: spacing.sm, marginTop: spacing.lg },
  resolvedRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  resolvedText: { color: colors.ink, marginTop: 2 },
  mapWrap: { marginTop: spacing.md },
  notice: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.inkSoft,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.sm,
  },
  paymentOptionSelected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  testBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cityError: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  testHint: { marginTop: spacing.md },
  summaryBlock: { gap: spacing.sm, marginTop: spacing.md },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryValue: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  summaryValueHighlight: { color: colors.success },
  divider: { height: 2, backgroundColor: colors.border, marginVertical: spacing.md },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalValue: { fontFamily: fonts.pixel, fontSize: 24, color: colors.gold },
  fieldError: { color: colors.danger, fontFamily: fonts.bodyMedium, fontSize: 13 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderWidth: 2,
    borderColor: colors.danger,
    padding: spacing.md,
  },
  errorBannerText: { flex: 1, color: colors.danger, fontFamily: fonts.bodyMedium, fontSize: 13 },
  pressed: { opacity: 0.85 },
});
