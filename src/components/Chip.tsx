// Filter / category chip. Square pixel style; selected chips turn lime.
// Optional `color` gives a chip its category colour (border when not selected).

import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts, spacing } from "@/theme";
import { haptics } from "@/utils/haptics";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

interface Props {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Shows a small × so the chip reads as "remove this filter". */
  removable?: boolean;
  disabled?: boolean;
  /** Category colour for the border, e.g. categoryAccent.protein. */
  color?: string;
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  removable,
  disabled,
  color,
}: Props) {
  const fg = selected ? colors.accentInk : colors.ink;
  return (
    <Pressable
      onPress={() => {
        haptics.select();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={removable ? `Remove filter ${label}` : label}
      style={({ pressed }) => [
        styles.chip,
        color && !selected ? { borderColor: color } : null,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && { opacity: 0.8 },
      ]}
    >
      {icon ? (
        <Ionicons name={icon} size={15} color={fg} style={{ marginRight: 6 }} />
      ) : null}
      <Text style={[styles.label, { color: fg }, disabled && styles.strike]}>
        {label}
      </Text>
      {removable ? (
        <Ionicons name="close" size={14} color={fg} style={{ marginLeft: 6 }} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    height: 38,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  disabled: { opacity: 0.45 },
  label: { fontFamily: fonts.bodyBold, fontSize: 13 },
  strike: { textDecorationLine: "line-through" },
});
