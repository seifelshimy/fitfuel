// Product image placeholder: a dark tile in the category's colour with its icon,
// like an item slot in a game. Phase 2 can swap this for real product photos.

import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { CATEGORIES, Product } from "@/models/product";
import { categoryAccent, categoryColors, colors, fonts } from "@/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export function ProductThumb({
  product,
  size,
}: {
  product: Product;
  size: number;
}) {
  const icon = (CATEGORIES.find((c) => c.id === product.category)?.icon ??
    "cube-outline") as IconName;
  const accent = categoryAccent[product.category] ?? colors.violet;
  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          backgroundColor:
            categoryColors[product.category] ?? colors.surfaceMuted,
        },
      ]}
      accessible={false}
    >
      <Ionicons name={icon} size={size * 0.4} color={accent} />
      {size >= 120 ? (
        <Text style={styles.brand}>{product.brand.toUpperCase()}</Text>
      ) : null}
      {!product.inStock ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>SOLD OUT</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  brand: {
    position: "absolute",
    bottom: 8,
    fontFamily: fonts.pixelMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.inkSoft,
  },
  badge: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontFamily: fonts.pixel, fontSize: 10, color: colors.accentInk },
});
