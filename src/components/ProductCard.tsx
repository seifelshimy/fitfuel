// Product shown as a game "loot card": category colour border, rarity strip,
// stat bars for protein and sugar, and the price in the pixel font.
// Same props as Phase 1 ("tile" for carousels, "row" for lists), so Home,
// Search and Wishlist get the new look without changes.

import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Product, startingPrice } from "@/models/product";
import { categoryAccent, colors, fonts, spacing, typography } from "@/theme";
import { formatPrice } from "@/utils/format";
import { cardStats, rarityFor } from "@/utils/loot";
import { PixelBar } from "./PixelBar";
import { PixelCard } from "./PixelCard";
import { ProductThumb } from "./ProductThumb";

interface Props {
  product: Product;
  onPress: () => void;
  /** "tile" for horizontal carousels, "row" for vertical lists. */
  layout?: "tile" | "row";
}

export function ProductCard({ product, onPress, layout = "tile" }: Props) {
  const price = startingPrice(product);
  const fromLabel = product.sizes.length > 1 ? "from " : "";
  const accent = categoryAccent[product.category] ?? colors.violet;
  const a11y = `${product.name} by ${product.brand}, ${fromLabel}${formatPrice(price)}, rated ${product.rating}${
    product.inStock ? "" : ", sold out"
  }`;

  if (layout === "row") {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <PixelCard borderColor={accent} padded={false} style={styles.rowWrap}>
          <View style={styles.row}>
            <ProductThumb product={product} size={84} />
            <View style={styles.rowBody}>
              <Text style={[styles.rarity, { color: accent }]}>
                {rarityFor(product.category)} · {product.brand}
              </Text>
              <Text style={styles.name} numberOfLines={2}>
                {product.name}
              </Text>
              <Rating value={product.rating} count={product.reviewCount} />
              <Text style={styles.price}>
                <Text style={styles.from}>{fromLabel}</Text>
                {formatPrice(price)}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.muted}
              style={styles.chevron}
            />
          </View>
        </PixelCard>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <PixelCard borderColor={accent} padded={false}>
        <View style={[styles.strip, { backgroundColor: accent }]}>
          <Text style={styles.stripText}>{rarityFor(product.category)}</Text>
          <Text style={styles.stripText}>{product.category.toUpperCase()}</Text>
        </View>
        <ProductThumb product={product} size={TILE_INNER} />
        <View style={styles.tileBody}>
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
          {cardStats(product.nutrition).map((s) => (
            <View key={s.label} style={styles.statRow}>
              <Text style={styles.statLabel}>{s.label}</Text>
              <View style={styles.statBar}>
                <PixelBar
                  value={s.fill}
                  segments={8}
                  height={6}
                  color={accent}
                />
              </View>
            </View>
          ))}
          <Text style={styles.price}>
            <Text style={styles.from}>{fromLabel}</Text>
            {formatPrice(price)}
          </Text>
          <Rating value={product.rating} />
        </View>
      </PixelCard>
    </Pressable>
  );
}

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <View style={styles.rating}>
      <Ionicons name="star" size={12} color={colors.star} />
      <Text style={styles.ratingText}>
        {value.toFixed(1)}
        {count !== undefined ? (
          <Text style={styles.ratingCount}>{`  (${count})`}</Text>
        ) : null}
      </Text>
    </View>
  );
}

const TILE_WIDTH = 160;
const TILE_INNER = TILE_WIDTH - 4 - 4; // minus the shadow offset and the 2px borders

const styles = StyleSheet.create({
  tile: { width: TILE_WIDTH, marginRight: spacing.md },
  strip: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  stripText: { fontFamily: fonts.pixel, fontSize: 10, color: colors.accentInk },
  tileBody: { padding: spacing.sm, gap: 4 },
  statRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  statLabel: { ...typography.caption, fontSize: 11, width: 46 },
  statBar: { flex: 1 },
  rowWrap: { marginBottom: spacing.md },
  row: { flexDirection: "row", alignItems: "center" },
  rowBody: {
    flex: 1,
    marginHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chevron: { marginRight: spacing.md },
  rarity: { fontFamily: fonts.pixelMedium, fontSize: 11 },
  name: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.ink,
    marginTop: 2,
    lineHeight: 18,
  },
  price: {
    fontFamily: fonts.pixel,
    fontSize: 16,
    color: colors.gold,
    marginTop: 4,
  },
  from: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  rating: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  ratingText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.inkSoft,
    marginLeft: 4,
  },
  ratingCount: { fontFamily: fonts.body, color: colors.muted },
  pressed: { opacity: 0.85 },
});
