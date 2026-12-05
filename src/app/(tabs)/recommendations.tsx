// Mohamed Salim: Screen 2 — Recommendations.
// Phase 2: opened from the Me hub, so it has a ScreenHeader with a back button.
// The old white "Active profile" banner is now a violet PixelCard, and every pick
// is a loot card with its category colour and a lime match score.

import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PixelCard } from '@/components/PixelCard';
import { RecommendationCard } from '@/components/RecommendationCard';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SelectChip } from '@/components/SelectChip';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Tag } from '@/components/Tag';
import { GOAL_LABELS, RESTRICTION_LABELS } from '@/models/fitness';
import { colors, fonts, spacing, typography } from '@/theme';
import { classFor } from '@/utils/loot';
import { GOAL_FILTERS, useRecommendationsViewModel } from '@/viewmodels/useRecommendationsViewModel';

export default function RecommendationsScreen() {
  const vm = useRecommendationsViewModel();

  if (vm.isLoading) {
    return <LoadingState message="Matching supplements to your build…" />;
  }
  if (vm.error) {
    return <ErrorState message={vm.error} onRetry={() => void vm.reload()} />;
  }

  const restrictions = vm.profile?.dietaryRestrictions.length
    ? vm.profile.dietaryRestrictions.map((item) => RESTRICTION_LABELS[item]).join(', ')
    : 'None';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenHeader title="Recommendations" subtitle="Supplements that match your build" />

        {vm.profile ? (
          <PixelCard borderColor={colors.violet}>
            <View style={styles.bannerTop}>
              <View style={styles.bannerText}>
                <Text style={typography.label}>Active profile</Text>
                <Text style={typography.title}>{vm.profile.fullName}</Text>
              </View>
              <Tag label={classFor(vm.profile.goal).toUpperCase()} color={colors.violetSoft} />
            </View>
            <Text style={styles.stats}>
              {vm.profile.weightKg} kg · {GOAL_LABELS[vm.profile.goal]}
            </Text>
            <Text style={styles.stats}>Restrictions: {restrictions}</Text>
          </PixelCard>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {GOAL_FILTERS.map((filter) => (
            <SelectChip
              key={filter}
              label={filter === 'profile' ? 'My goal' : GOAL_LABELS[filter]}
              selected={vm.goalFilter === filter}
              onPress={() => vm.setGoalFilter(filter)}
              color={colors.violetSoft}
            />
          ))}
        </ScrollView>

        {vm.isEmpty ? (
          <EmptyState
            icon="flame-outline"
            title="No matching supplements"
            message="Nothing in the catalog fits this goal and your dietary restrictions."
            actionLabel="Reset to my goal"
            onAction={vm.resetFilter}
          />
        ) : (
          <>
            <Text style={typography.caption}>
              {vm.recommendations.length} picks for{' '}
              {vm.activeGoal ? GOAL_LABELS[vm.activeGoal] : 'your goal'}
            </Text>
            {vm.recommendations.map((item) => (
              <RecommendationCard
                key={item.id}
                recommendation={item}
                matchesBuild={
                  vm.profile ? item.targetGoals.includes(vm.profile.goal) : false
                }
              />
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  bannerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  bannerText: { flex: 1, gap: 2 },
  stats: { fontFamily: fonts.body, fontSize: 14, color: colors.inkSoft, marginTop: spacing.xs },
  chips: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs },
});
