// Top bar shown to guests on every tab: browse freely, log in when you want to
// buy or save things (Seif Elshimy). Signed-in users never see it.

import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, spacing } from '@/theme';
import { haptics } from '@/utils/haptics';

export function GuestHeader() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
      <Text style={styles.text} numberOfLines={2}>
        Browsing as a guest
      </Text>
      <Pressable
        onPress={() => {
          haptics.tap();
          router.push('/login');
        }}
        accessibilityRole="button"
        style={({ pressed }) => [styles.outline, pressed && styles.pressed]}
      >
        <Text style={styles.outlineText}>Log in</Text>
      </Pressable>
      <Pressable
        onPress={() => {
          haptics.tap();
          router.push('/sign-up');
        }}
        accessibilityRole="button"
        style={({ pressed }) => [styles.solid, pressed && styles.pressed]}
      >
        <Text style={styles.solidText}>Sign up</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  text: { flex: 1, fontFamily: fonts.pixelMedium, fontSize: 13, color: colors.muted },
  outline: { minHeight: 40, paddingHorizontal: spacing.md, borderWidth: 2, borderColor: colors.accent, justifyContent: 'center' },
  outlineText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.accent },
  solid: { minHeight: 40, paddingHorizontal: spacing.md, backgroundColor: colors.accent, justifyContent: 'center' },
  solidText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.accentInk },
  pressed: { opacity: 0.8 },
});
