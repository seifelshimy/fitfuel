// View: Me hub (Seif Elshimy).
// The 5th tab. Opens every screen that is not a main tab: fitness profile,
// recommendations, daily quests, wishlist, orders and the Control room.
// Only renders what useMeViewModel gives it.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PixelCard } from '@/components/PixelCard';
import { Tag } from '@/components/Tag';
import { colors, fonts, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';
import { useMeViewModel } from '@/viewmodels/useMeViewModel';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export default function MeScreen() {
  const vm = useMeViewModel();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={typography.display} accessibilityRole="header">
          Me
        </Text>

        {/* Player card */}
        <PixelCard borderColor={colors.violet} style={styles.player}>
          <View style={styles.playerRow}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={28} color={colors.accentInk} />
            </View>
            <View style={styles.playerText}>
              <Text style={styles.playerName} numberOfLines={1}>
                {vm.playerName}
              </Text>
              <Tag label={`CLASS: ${vm.playerClass.toUpperCase()}`} color={colors.violet} />
            </View>
          </View>
          {!vm.hasProfile ? (
            <Text style={[typography.caption, styles.hint]}>Set up your fitness profile to unlock your class.</Text>
          ) : null}
        </PixelCard>

        {vm.sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={typography.label}>{section.title}</Text>
            {section.links.map((link) => (
              <Pressable
                key={link.key}
                onPress={() => {
                  haptics.tap();
                  router.push(link.href);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${link.title}, ${link.subtitle}`}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={[styles.iconBox, { borderColor: link.color }]}>
                  <Ionicons name={link.icon as IconName} size={22} color={link.color} />
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{link.title}</Text>
                  <Text style={typography.caption}>{link.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl * 2, gap: spacing.lg },
  player: { marginTop: spacing.xs },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 56, height: 56, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  playerText: { flex: 1, gap: spacing.xs },
  playerName: { fontFamily: fonts.pixel, fontSize: 22, color: colors.ink },
  hint: { marginTop: spacing.sm },
  section: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  iconBox: { width: 42, height: 42, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
});
