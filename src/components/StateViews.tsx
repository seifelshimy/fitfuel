// Shared loading, empty and error states (UI requirement: clear feedback
// for loading, empty and error states). Every screen uses these.
// Phase 2 look: pixel blocks for loading, framed pixel icons for empty and error.

import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { colors, fonts, spacing, typography } from "@/theme";
import { PrimaryButton } from "./PrimaryButton";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Three lime blocks that light up one after another.
function PixelDots() {
  const step = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(step, {
        toValue: 3,
        duration: 900,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [step]);
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            {
              opacity: step.interpolate({
                inputRange: [i, i + 0.5, i + 1],
                outputRange: [1, 0.25, 0.25],
                extrapolate: "clamp",
              }),
            },
          ]}
        />
      ))}
    </View>
  );
}

export function LoadingState({ message = "Loading…" }: { message?: string }) {
  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
    >
      <PixelDots />
      <Text style={[styles.pixelText, styles.gap]}>{message}</Text>
    </View>
  );
}

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = "search-outline",
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconBox}>
        <Ionicons name={icon} size={30} color={colors.violetSoft} />
      </View>
      <Text style={[styles.title, styles.gap]}>{title}</Text>
      {message ? (
        <Text style={[typography.body, styles.center, styles.smallGap]}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <PrimaryButton label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
  title = "The gym's offline",
}: {
  message: string;
  onRetry?: () => void;
  title?: string;
}) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={[styles.iconBox, styles.errorBox]}>
        <Ionicons
          name="cloud-offline-outline"
          size={30}
          color={colors.danger}
        />
      </View>
      <Text style={[styles.title, styles.gap]}>{title}</Text>
      <Text style={[typography.body, styles.center, styles.smallGap]}>
        {message}
      </Text>
      {onRetry ? (
        <View style={styles.action}>
          <PrimaryButton
            label="Try again"
            icon="refresh"
            onPress={onRetry}
            variant="danger"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xxl,
    minHeight: 280,
  },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 14, height: 14, backgroundColor: colors.accent },
  iconBox: {
    width: 68,
    height: 68,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: colors.violet,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  errorBox: {
    borderStyle: "solid",
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  title: {
    fontFamily: fonts.pixel,
    fontSize: 20,
    color: colors.ink,
    textAlign: "center",
  },
  pixelText: {
    fontFamily: fonts.pixelMedium,
    fontSize: 15,
    color: colors.muted,
  },
  center: { textAlign: "center" },
  gap: { marginTop: spacing.lg },
  smallGap: { marginTop: spacing.xs, maxWidth: 300 },
  action: { marginTop: spacing.xl, minWidth: 180 },
});
