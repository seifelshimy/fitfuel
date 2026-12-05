// Segmented "game" progress bar used for stats, the fuel gauge, stock and quests.

import { StyleSheet, View } from "react-native";
import { colors } from "@/theme";

interface Props {
  /** How full the bar is, from 0 to 1. */
  value: number;
  segments?: number;
  color?: string;
  height?: number;
  /** Read out by screen readers, e.g. "Protein 27 grams". */
  accessibilityLabel?: string;
}

export function PixelBar({
  value,
  segments = 10,
  color = colors.accent,
  height = 10,
  accessibilityLabel,
}: Props) {
  const safe = Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0;
  const lit = Math.round(safe * segments);
  return (
    <View
      style={styles.row}
      accessible={!!accessibilityLabel}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(safe * 100) }}
    >
      {Array.from({ length: segments }, (_, i) => (
        <View
          key={i}
          style={[
            styles.cell,
            { height, backgroundColor: i < lit ? color : colors.track },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 2 },
  cell: { flex: 1 },
});
