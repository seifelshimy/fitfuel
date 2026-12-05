// A card with the hard "arcade" shadow from the design: a solid black block
// offset down-right. Drawn as a real View behind the card, so it looks the same
// on Android and iOS (Android ignores shadowOffset).

import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { colors, spacing } from "@/theme";

const OFFSET = 4;

interface Props {
  children: React.ReactNode;
  /** Border colour, e.g. a category accent for loot cards. */
  borderColor?: string;
  backgroundColor?: string;
  /** Adds inner padding. Turn off for cards whose content touches the edges. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PixelCard({
  children,
  borderColor = colors.border,
  backgroundColor = colors.surface,
  padded = true,
  style,
}: Props) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.shadow} />
      <View
        style={[
          styles.card,
          { borderColor, backgroundColor },
          padded && styles.padded,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingRight: OFFSET, paddingBottom: OFFSET },
  shadow: {
    position: "absolute",
    top: OFFSET,
    left: OFFSET,
    right: 0,
    bottom: 0,
    backgroundColor: colors.shadow,
  },
  card: { borderWidth: 2, overflow: "hidden" },
  padded: { padding: spacing.md },
});
