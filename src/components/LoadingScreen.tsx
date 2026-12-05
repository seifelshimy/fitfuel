// Animated intro shown once when the app starts, right after the fonts load.
// A pixel shaker bottle fills with lime "protein" while a segmented bar counts to 100%.
// It sits on top of the app (absolute fill), so the screens and their data load
// behind it at the same time. When it finishes it fades out and calls onFinish.

import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { colors, fonts, spacing } from "@/theme";

const SEGMENTS = 20; // blocks in the progress bar
const FILL_MS = 2200; // how long the bottle takes to fill
const FADE_MS = 250; // fade-out at the end
const TIP_EVERY_MS = 1100; // how often the tip changes
const LIQUID_MAX = 160; // inner height of the bottle in px

const TIPS = [
  "Creatine works best taken every day, even on rest days.",
  "Whey isolate digests fast, so it suits the hour after training.",
  "Vitamin D3 is absorbed better with a meal that has some fat.",
  "Most people need 1.6 to 2.2 g of protein per kg to build muscle.",
];

// The line next to the percentage changes as the bottle fills.
function statusFor(percent: number): string {
  if (percent < 35) return "Mixing your protein";
  if (percent < 70) return "Loading your macros";
  if (percent < 100) return "Warming up the gym";
  return "Ready!";
}

type Props = {
  onFinish: () => void;
};

export function LoadingScreen({ onFinish }: Props) {
  const fill = useRef(new Animated.Value(0)).current; // 0 → 1
  const opacity = useRef(new Animated.Value(1)).current; // 1 → 0 at the end
  const [percent, setPercent] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);

  // Fill the bottle, then fade out and tell RootLayout we are done.
  useEffect(() => {
    let cancelled = false;
    const listener = fill.addListener(({ value }) =>
      setPercent(Math.round(value * 100)),
    );

    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false) // if the check fails, just use the normal animation
      .then((reduceMotion) => {
        if (cancelled) return;
        Animated.sequence([
          Animated.timing(fill, {
            toValue: 1,
            duration: reduceMotion ? 500 : FILL_MS,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false, // height cannot run on the native driver
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: FADE_MS,
            useNativeDriver: false,
          }),
        ]).start(({ finished }) => {
          if (finished && !cancelled) onFinish();
        });
      });

    return () => {
      cancelled = true;
      fill.removeListener(listener);
      fill.stopAnimation();
      opacity.stopAnimation();
    };
  }, [fill, opacity, onFinish]);

  // Rotate the tips while loading.
  useEffect(() => {
    const timer = setInterval(
      () => setTipIndex((i) => (i + 1) % TIPS.length),
      TIP_EVERY_MS,
    );
    return () => clearInterval(timer);
  }, []);

  const liquidHeight = fill.interpolate({
    inputRange: [0, 1],
    outputRange: [LIQUID_MAX * 0.08, LIQUID_MAX],
  });
  const litSegments = Math.round((percent / 100) * SEGMENTS);

  return (
    <Animated.View
      style={[styles.screen, { opacity }]}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading FitFuel"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
    >
      <View style={styles.glow} />

      {/* Pixel shaker bottle built from plain Views */}
      <View style={styles.bottle} accessible={false}>
        <View style={styles.cap} />
        <View style={styles.lid}>
          <View style={styles.lidShine} />
        </View>
        <View style={styles.body}>
          <Animated.View style={[styles.liquid, { height: liquidHeight }]}>
            <View style={styles.liquidTop} />
          </Animated.View>
          <View style={styles.shine} />
          <View style={styles.label}>
            <View style={styles.labelDot} />
            <View style={styles.labelDot} />
            <View style={styles.labelDot} />
          </View>
        </View>
      </View>

      <View style={styles.brand}>
        <Text style={styles.logo}>
          FIT<Text style={styles.logoAccent}>FUEL</Text>
        </Text>
        <Text style={styles.tagline}>Level up your gains</Text>
      </View>

      <View style={styles.progressBlock}>
        <View style={styles.bar}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <View
              key={i}
              style={[
                styles.segment,
                {
                  backgroundColor:
                    i < litSegments ? colors.accent : colors.track,
                },
              ]}
            />
          ))}
        </View>
        <View style={styles.progressRow}>
          <Text style={styles.status}>{statusFor(percent)}</Text>
          <Text style={styles.percent}>{percent}%</Text>
        </View>
      </View>

      <View style={styles.tipBlock}>
        <Text style={styles.tipLabel}>
          Tip {tipIndex + 1} of {TIPS.length}
        </Text>
        <Text style={styles.tip}>{TIPS[tipIndex]}</Text>
      </View>
    </Animated.View>
  );
}

const PX = 4; // one "pixel" of the bottle

const styles = StyleSheet.create({
  screen: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xxl + spacing.sm,
    gap: spacing.xl + spacing.xs,
  },
  glow: {
    position: "absolute",
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: colors.violet,
    opacity: 0.08,
    top: "22%",
  },
  bottle: { alignItems: "center" },
  cap: { width: PX * 12, height: PX * 3, backgroundColor: colors.violet },
  lid: { width: PX * 16, height: PX * 5, backgroundColor: colors.shakerLid },
  lidShine: { height: PX, backgroundColor: colors.violetSoft },
  body: {
    width: PX * 24,
    height: LIQUID_MAX + PX * 4,
    backgroundColor: colors.surfaceMuted,
    borderWidth: PX,
    borderColor: colors.shakerOutline,
    justifyContent: "flex-end",
    padding: PX - 2,
  },
  liquid: { width: "100%", backgroundColor: colors.accent },
  liquidTop: { height: PX * 2, backgroundColor: colors.shakerFoam },
  shine: {
    position: "absolute",
    left: PX,
    top: PX * 2,
    width: PX * 2,
    height: PX * 28,
    backgroundColor: colors.white,
    opacity: 0.18,
  },
  label: {
    position: "absolute",
    alignSelf: "center",
    top: "45%",
    flexDirection: "row",
    gap: PX,
    padding: PX,
    backgroundColor: colors.background,
    opacity: 0.9,
  },
  labelDot: { width: PX * 2, height: PX * 2, backgroundColor: colors.accent },
  brand: { alignItems: "center", gap: spacing.xs },
  logo: {
    fontFamily: fonts.pixel,
    fontSize: 44,
    letterSpacing: 2,
    color: colors.ink,
  },
  logoAccent: { color: colors.accent },
  tagline: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  progressBlock: { alignSelf: "stretch", gap: spacing.sm + 2 },
  bar: {
    flexDirection: "row",
    gap: 3,
    padding: PX,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  segment: { flex: 1, height: 14 },
  progressRow: { flexDirection: "row", justifyContent: "space-between" },
  status: { fontFamily: fonts.pixelMedium, fontSize: 15, color: colors.muted },
  percent: { fontFamily: fonts.pixel, fontSize: 15, color: colors.accent },
  tipBlock: {
    position: "absolute",
    bottom: spacing.xxl + spacing.md,
    left: spacing.xxl + spacing.sm,
    right: spacing.xxl + spacing.sm,
    alignItems: "center",
    gap: spacing.xs + 2,
  },
  tipLabel: {
    fontFamily: fonts.pixelMedium,
    fontSize: 12,
    color: colors.violet,
  },
  tip: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSoft,
    textAlign: "center",
  },
});
