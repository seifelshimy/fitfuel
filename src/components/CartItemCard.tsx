// One line in the stack (Saif Nasr, 242769).
// Phase 2: pixel loot card — the border takes the category's rarity colour,
// the stepper is square, and + / - give a light haptic tap.

import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CartItem } from '@/models/order';
import { categoryAccent, colors, fonts, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import { PixelCard } from './PixelCard';
import { ProductThumb } from './ProductThumb';
import { Tag } from './Tag';

/** Ahmed's "Only X left" rule: stock of 1-5 counts as low. */
const LOW_STOCK_LIMIT = 5;

interface Props {
  item: CartItem;
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
}

export function CartItemCard({ item, onIncrease, onDecrease, onRemove }: Props) {
  const canDecrease = item.quantity > 1;
  const canIncrease = item.quantity < item.stock;
  const accent = (item.category && categoryAccent[item.category]) || colors.border;

  return (
    <PixelCard borderColor={accent}>
      <View style={styles.row}>
        <View style={[styles.thumb, { borderColor: accent }]}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.image} accessibilityIgnoresInvertColors />
          ) : (
            // Edited by Seif Elshimy (Phase 2): the shared pixel tub, like every other product picture.
            <ProductThumb product={{ brand: item.brand, inStock: true, category: item.category }} size={68} />
          )}
        </View>

        <View style={styles.info}>
          <View style={styles.headerRow}>
            <View style={styles.titles}>
              <Text style={typography.label}>{item.brand}</Text>
              <Text style={[typography.subtitle, styles.name]} numberOfLines={2}>
                {item.name}
              </Text>
            </View>
            <Pressable
              onPress={onRemove}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.name} from your stack`}
              style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          </View>

          <Text style={typography.caption}>
            {item.flavor} · {item.weight}
          </Text>

          {item.category ? (
            <View style={styles.tagRow}>
              <Tag label={item.category.toUpperCase()} variant="outline" color={accent} />
            </View>
          ) : null}

          <View style={styles.footerRow}>
            <View>
              <Text style={styles.price}>{formatPrice(item.price * item.quantity)}</Text>
              {item.quantity > 1 ? (
                <Text style={typography.caption}>{formatPrice(item.price)} each</Text>
              ) : null}
            </View>

            <View style={styles.stepper}>
              <Pressable
                onPress={onDecrease}
                disabled={!canDecrease}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Decrease quantity of ${item.name}`}
                style={({ pressed }) => [styles.stepButton, !canDecrease && styles.disabled, pressed && styles.pressed]}
              >
                <Ionicons name="remove" size={18} color={colors.ink} />
              </Pressable>
              <Text style={styles.quantity} accessibilityLabel={`Quantity ${item.quantity}`}>
                {item.quantity}
              </Text>
              <Pressable
                onPress={onIncrease}
                disabled={!canIncrease}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Increase quantity of ${item.name}`}
                style={({ pressed }) => [
                  styles.stepButton,
                  styles.stepButtonPlus,
                  !canIncrease && styles.disabled,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="add" size={18} color={colors.accentInk} />
              </Pressable>
            </View>
          </View>

          {/* At the ceiling: "ONLY n LEFT" only when stock is really low (1-5),
              otherwise the limit is the per-order maximum, so say that instead. */}
          {!canIncrease ? (
            <View style={styles.tagRow}>
              <Tag
                label={item.stock <= LOW_STOCK_LIMIT ? `ONLY ${item.stock} LEFT` : `MAX ${item.stock} PER ORDER`}
                color={colors.warning}
              />
            </View>
          ) : null}
        </View>
      </View>
    </PixelCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  thumb: {
    width: 72,
    height: 72,
    borderWidth: 2,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  info: { flex: 1, gap: spacing.xs },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start' },
  titles: { flex: 1, gap: 2 },
  name: { fontSize: 15 },
  removeButton: { padding: spacing.xs, marginLeft: spacing.sm },
  tagRow: { flexDirection: 'row', marginTop: 2 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  price: { fontFamily: fonts.pixel, fontSize: 18, color: colors.gold },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  stepButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  stepButtonPlus: { backgroundColor: colors.accent },
  quantity: {
    minWidth: 34,
    textAlign: 'center',
    fontFamily: fonts.pixel,
    fontSize: 16,
    color: colors.ink,
  },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.7 },
});
