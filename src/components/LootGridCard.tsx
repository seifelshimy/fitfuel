// Loot card for the 2-column "Matches your build" grid on Home (Ahmed Mohamed, Phase 2).
// Rarity strip with a HOT / ONLY X LEFT / SOLD OUT tag, item slot, two stat bars,
// the price and a "+" button that adds the item to the stack in one tap.

import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Product, startingPrice } from '@/models/product';
import { categoryAccent, colors, fonts, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import { cardStats, rarityFor } from '@/utils/loot';
import { lootTag, stockBadge } from '@/utils/shopLabels';
import { PixelBar } from './PixelBar';
import { PixelCard } from './PixelCard';
import { ProductThumb } from './ProductThumb';

interface Props {
  product: Product;
  width: number;
  onPress: () => void;
  onQuickAdd: () => void;
}

const SHADOW = 4; // PixelCard's offset shadow
const BORDER = 2;

export function LootGridCard({ product, width, onPress, onQuickAdd }: Props) {
  const accent = categoryAccent[product.category] ?? colors.violet;
  const tag = lootTag(product);
  const soldOut = stockBadge(product).level === 'out';
  const price = startingPrice(product);
  const inner = width - SHADOW - BORDER * 2;

  // The card and the "+" are two separate buttons side by side (a button inside a
  // button is not allowed on the web), so the price row sits outside the card button.
  return (
    <View style={{ width }}>
      <PixelCard borderColor={accent} padded={false}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`${product.name} by ${product.brand}, ${formatPrice(price)}${tag ? `, ${tag.toLowerCase()}` : ''}`}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <View style={[styles.strip, { backgroundColor: accent }]}>
            <Text style={styles.stripText} numberOfLines={1}>
              {rarityFor(product.category)} · {product.category.toUpperCase()}
            </Text>
            {tag ? <Text style={styles.stripText}>{tag === 'SOLD OUT' ? 'OUT' : tag.replace('ONLY ', '')}</Text> : null}
          </View>
          <ProductThumb product={product} size={inner} />
          <View style={styles.top}>
            <Text style={styles.name} numberOfLines={1}>
              {product.name}
            </Text>
            {cardStats(product.nutrition).map((s) => (
              <View key={s.label} style={styles.statRow}>
                <Text style={styles.statLabel}>{s.label}</Text>
                <View style={styles.flex}>
                  <PixelBar value={s.fill} segments={8} height={6} color={accent} accessibilityLabel={`${s.label} ${s.value}`} />
                </View>
              </View>
            ))}
          </View>
        </Pressable>
        <View style={styles.bottomWrap}>
          <View style={styles.bottom}>
            <Text style={styles.price} numberOfLines={1}>
              {formatPrice(price)}
            </Text>
            <Pressable
              onPress={onQuickAdd}
              disabled={soldOut}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={soldOut ? `${product.name} is sold out` : `Add ${product.name} to stack`}
              accessibilityState={{ disabled: soldOut }}
              style={({ pressed }) => [
                styles.add,
                { backgroundColor: soldOut ? colors.track : colors.accent },
                pressed && styles.addPressed,
              ]}
            >
              <Ionicons name={soldOut ? 'close' : 'add'} size={20} color={soldOut ? colors.muted : colors.accentInk} />
            </Pressable>
          </View>
        </View>
      </PixelCard>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  strip: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, paddingVertical: 3, gap: 4 },
  stripText: { fontFamily: fonts.pixel, fontSize: 10, color: colors.accentInk, flexShrink: 1 },
  top: { paddingHorizontal: spacing.sm, paddingTop: spacing.sm, gap: 4 },
  bottomWrap: { paddingHorizontal: spacing.sm, paddingBottom: spacing.sm },
  name: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statLabel: { ...typography.caption, fontSize: 11, width: 44 },
  flex: { flex: 1 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  price: { fontFamily: fonts.pixel, fontSize: 15, color: colors.gold, flexShrink: 1 },
  add: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  addPressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
