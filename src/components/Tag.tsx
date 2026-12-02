// Small pixel-font badge: rarity, "ONLY 3 LEFT", "SOLD OUT", "-10%", "Matches your build".

import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@/theme";

interface Props {
  label: string;
  /** Solid: coloured background with dark text. Outline: coloured border and text. */
  variant?: "solid" | "outline";
  color?: string;
}

export function Tag({
  label,
  variant = "solid",
  color = colors.accent,
}: Props) {
  const solid = variant === "solid";
  return (
    <View
      style={[
        styles.tag,
        solid
          ? { backgroundColor: color }
          : { borderColor: color, borderWidth: 2 },
      ]}
    >
      <Text style={[styles.text, { color: solid ? colors.accentInk : color }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3 },
  text: { fontFamily: fonts.pixel, fontSize: 11, letterSpacing: 0.4 },
});
