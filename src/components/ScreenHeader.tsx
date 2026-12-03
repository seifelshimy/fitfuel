// Screen title bar with an optional back button (Phase 2 shared component).
// Screens opened from the Me hub are not in the tab bar, so they need their own
// way back: router.back() if there is history, otherwise the Me hub.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

interface Props {
  title: string;
  subtitle?: string;
  /** Show the back button (default true). Main tabs pass false. */
  showBack?: boolean;
  /** Optional element on the right, e.g. an add button or a streak badge. */
  right?: React.ReactNode;
}

export function goBackOrMe() {
  if (router.canGoBack()) router.back();
  else router.replace('/me');
}

export function ScreenHeader({ title, subtitle, showBack = true, right }: Props) {
  return (
    <View style={styles.row}>
      {showBack ? (
        <Pressable
          onPress={() => {
            haptics.tap();
            goBackOrMe();
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>
      ) : null}
      <View style={styles.text}>
        <Text style={typography.display} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text style={typography.caption}>{subtitle}</Text> : null}
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  back: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  text: { flex: 1, gap: 2 },
});
