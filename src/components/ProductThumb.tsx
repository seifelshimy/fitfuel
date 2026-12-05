// Shared component (Seif Elshimy, Phase 2): the product picture used on every screen.
// Each product is drawn as a pixel-art supplement tub, like the Phase 2 mockup:
// white lid, jar in the category colour, dark label window with two gold squares,
// a light strip on the left and a hard black shadow. Built only from Views on a
// 16 x 16 pixel grid, so it needs no image files and stays sharp at any size.
// Same props as before (product, size), so no screen has to change. Phase 2: also
// takes a cart line (brand, inStock, optional category), so the Stack shows the tub too.
// Requested by Ahmed Mohamed; this version is Seif's.

import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Product } from '@/models/product';
import { categoryAccent, categoryColors, colors, fonts } from '@/theme';

const GRID = 16; // the drawing is 16 x 16 "pixels"

// Each part of the tub as [x, y, width, height] in grid pixels.
const LID: Rect = [4, 2, 8, 2];
const JAR: Rect = [3, 4, 10, 9];
const SHINE: Rect = [4, 5, 1, 7];
const LABEL: Rect = [5, 6, 6, 4];
const GOLD_1: Rect = [6, 7, 1, 1];
const GOLD_2: Rect = [8, 7, 1, 1];
const SHADOW_OFFSET = 1;

type Rect = [x: number, y: number, w: number, h: number];

/** What the drawing needs: a full Product works, and so does a cart line (no category on old carts). */
export type ThumbProduct = Pick<Product, 'brand' | 'inStock'> & { category?: Product['category'] };

export function ProductThumb({ product, size }: { product: ThumbProduct; size: number }) {
  const accent = (product.category && categoryAccent[product.category]) || colors.violet;
  const tile = (product.category && categoryColors[product.category]) || colors.surfaceMuted;
  const showBrand = size >= 120;

  // On big pictures the tub moves up a little to leave room for the brand name.
  const lift = showBrand ? 1 : 0;
  const px = size / GRID;

  // Turns a grid rectangle into an absolutely positioned box, rounded to whole
  // screen pixels so the edges stay crisp.
  const box = ([x, y, w, h]: Rect, color: string, dx = 0, dy = 0): ViewStyle => {
    const left = Math.round((x + dx) * px);
    const top = Math.round((y + dy - lift) * px);
    return {
      position: 'absolute',
      left,
      top,
      width: Math.round((x + dx + w) * px) - left,
      height: Math.round((y + dy - lift + h) * px) - top,
      backgroundColor: color,
    };
  };

  return (
    <View style={[styles.tile, { width: size, height: size, backgroundColor: tile }]} accessible={false}>
      <View style={[StyleSheet.absoluteFill, !product.inStock && styles.faded]}>
        {/* Hard shadow: the lid and jar shapes, moved one pixel right and down */}
        <View style={box(LID, colors.accentInk, SHADOW_OFFSET, SHADOW_OFFSET)} />
        <View style={box(JAR, colors.accentInk, SHADOW_OFFSET, SHADOW_OFFSET)} />
        <View style={box(LID, colors.ink)} />
        <View style={box(JAR, accent)} />
        <View style={[box(SHINE, colors.ink), styles.shine]} />
        <View style={box(LABEL, colors.accentInk)} />
        <View style={box(GOLD_1, colors.gold)} />
        <View style={box(GOLD_2, colors.gold)} />
      </View>

      {showBrand ? (
        <Text style={styles.brand} numberOfLines={1}>
          {product.brand.toUpperCase()}
        </Text>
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
  tile: { overflow: 'hidden' },
  faded: { opacity: 0.35 },
  shine: { opacity: 0.35 },
  brand: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    textAlign: 'center',
    fontFamily: fonts.pixelMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.inkSoft,
  },
  badge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontFamily: fonts.pixel, fontSize: 10, color: colors.accentInk },
});
