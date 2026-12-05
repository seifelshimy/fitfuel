// View: Me hub (Seif Elshimy).
// The 5th tab. Opens every screen that is not a main tab: fitness profile,
// recommendations, daily quests, wishlist, orders and the Control room.
// The player card also shows the Daily quests streak, level and XP bar; tapping
// that part opens Daily quests. Only renders what useMeViewModel gives it.

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormMessage } from '@/components/FormMessage';
import { PixelBar } from '@/components/PixelBar';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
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

        {vm.isGuest ? (
          <PixelCard borderColor={colors.accent}>
            <Text style={styles.playerName}>Join the game</Text>
            <Text style={[typography.body, styles.hint]}>
              Log in to check out, save your wishlist, track orders and get daily supplement quests.
            </Text>
            <View style={styles.guestButtons}>
              <View style={styles.flex}>
                <PrimaryButton label="Log in" onPress={() => router.push('/login')} />
              </View>
              <View style={styles.flex}>
                <PrimaryButton label="Sign up" variant="secondary" onPress={() => router.push('/sign-up')} />
              </View>
            </View>
          </PixelCard>
        ) : null}

        {/* Player card */}
        {!vm.isGuest ? (
        <PixelCard borderColor={colors.violet} style={styles.player}>
          <View style={styles.playerRow}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={28} color={colors.accentInk} />
            </View>
            <View style={styles.playerText}>
              <Text style={styles.playerName} numberOfLines={1}>
                {vm.playerName}
              </Text>
              {vm.email ? <Text style={typography.caption}>{vm.email}</Text> : null}
              <View style={styles.tags}>
                <Tag label={`CLASS: ${vm.playerClass.toUpperCase()}`} color={colors.violet} />
                {vm.isAdmin ? <Tag label="STORE OWNER" color={colors.gold} /> : null}
              </View>
            </View>
          </View>
          {/* Daily quests stats: tap to open the quests */}
          <Pressable
            onPress={() => {
              haptics.tap();
              router.push('/reminders');
            }}
            accessibilityRole="button"
            accessibilityLabel={`${vm.streak} day streak, level ${vm.level}, ${vm.xpToNext} XP to the next level. Open Daily quests`}
            style={({ pressed }) => [styles.stats, pressed && styles.pressed]}
          >
            <View style={styles.statsRow}>
              <Ionicons name="flame" size={18} color={vm.streak > 0 ? colors.gold : colors.muted} />
              <Text style={styles.statText}>{vm.streak}-DAY STREAK</Text>
              <Text style={styles.statText}>·</Text>
              <Text style={[styles.statText, { color: colors.violetSoft }]}>LV {vm.level}</Text>
              <Text style={styles.statText}>·</Text>
              <Text style={styles.statText}>{vm.xp} XP</Text>
            </View>
            <PixelBar
              value={vm.todayTotal > 0 ? vm.todayDone / vm.todayTotal : 0}
              segments={Math.min(Math.max(vm.todayTotal, 1), 12)}
              color={colors.accent}
            />
            <Text style={typography.caption}>
              Today {vm.todayDone}/{vm.todayTotal} quests · {vm.xpToNext} XP to level {vm.level + 1}
            </Text>
          </Pressable>
          {!vm.hasProfile ? (
            <Text style={[typography.caption, styles.hint]}>Set up your fitness profile to unlock your class.</Text>
          ) : null}
        </PixelCard>
        ) : null}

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

        {vm.signOutError ? <FormMessage text={vm.signOutError} /> : null}
        {!vm.isGuest ? (
          <PrimaryButton
            label={vm.signingOut ? 'Logging out…' : 'Log out'}
            icon="log-out-outline"
            variant="secondary"
            onPress={vm.logOut}
            disabled={vm.signingOut}
          />
        ) : null}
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
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  hint: { marginTop: spacing.sm },
  guestButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  flex: { flex: 1 },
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
  stats: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 2, borderTopColor: colors.border, gap: spacing.sm },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  statText: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.ink },
});
