// Main button with the arcade look: solid colour, black border and a hard shadow
// that the button "presses into" when tapped. Same props as Phase 1, so every
// screen that already uses it gets the new style automatically.

import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, spacing } from "@/theme";
import { haptics } from "@/utils/haptics";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

interface Props {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "accent" | "danger";
  icon?: IconName;
  disabled?: boolean;
}

const OFFSET = 4;

export function PrimaryButton({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled,
}: Props) {
  const palette = {
    primary: {
      bg: colors.accent,
      fg: colors.accentInk,
      border: colors.accentInk,
    },
    accent: {
      bg: colors.accent,
      fg: colors.accentInk,
      border: colors.accentInk,
    },
    secondary: { bg: colors.surface, fg: colors.ink, border: colors.border },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.danger },
  }[variant];
  const hasShadow = variant !== "secondary";

  return (
    <Pressable
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[styles.wrap, disabled && styles.disabled]}
    >
      {({ pressed }) => (
        <>
          {hasShadow ? <View style={styles.shadow} /> : null}
          <View
            style={[
              styles.button,
              { backgroundColor: palette.bg, borderColor: palette.border },
              pressed && hasShadow && styles.pressed,
            ]}
          >
            {icon ? (
              <Ionicons
                name={icon}
                size={18}
                color={palette.fg}
                style={styles.icon}
              />
            ) : null}
            <Text style={[styles.label, { color: palette.fg }]}>{label}</Text>
          </View>
        </>
      )}
    </Pressable>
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
  button: {
    minHeight: 50,
    borderWidth: 2,
    paddingHorizontal: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  // When pressed, the button moves onto its shadow, like a real arcade button.
  pressed: { transform: [{ translateX: OFFSET }, { translateY: OFFSET }] },
  icon: { marginRight: spacing.sm },
  label: { fontFamily: fonts.pixel, fontSize: 17, letterSpacing: 0.3 },
  disabled: { opacity: 0.4 },
});
