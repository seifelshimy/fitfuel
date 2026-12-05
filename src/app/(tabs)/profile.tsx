// Mohamed Salim: Screen 1 — Fitness Profile.
// Phase 2: opened from the Me hub, so it has a ScreenHeader with a back button.
// Dark pixel restyle, the goal is shown as a game "class", and the daily targets
// are segmented bars. Inputs use the shared FormField so errors look the same
// everywhere in the app.

import { KeyboardTypeOptions, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FormField } from '@/components/FormField';
import { MacroTargetCard } from '@/components/MacroTargetCard';
import { PixelCard } from '@/components/PixelCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { SelectChip } from '@/components/SelectChip';
import { EmptyState, ErrorState, LoadingState } from '@/components/StateViews';
import { Tag } from '@/components/Tag';
import {
  ACTIVITY_LABELS,
  ActivityLevel,
  DietaryRestriction,
  FitnessGoal,
  GOAL_LABELS,
  ProfileFormField,
  RESTRICTION_LABELS,
} from '@/models/fitness';
import { colors, fonts, spacing, typography } from '@/theme';
import { classFor } from '@/utils/loot';
import { useProfileViewModel } from '@/viewmodels/useProfileViewModel';

const GOALS = Object.keys(GOAL_LABELS) as FitnessGoal[];
const ACTIVITY_LEVELS = Object.keys(ACTIVITY_LABELS) as ActivityLevel[];
const RESTRICTIONS = Object.keys(RESTRICTION_LABELS) as DietaryRestriction[];

const FIELDS: Array<{
  key: ProfileFormField;
  label: string;
  placeholder: string;
  keyboardType: KeyboardTypeOptions;
}> = [
  // Edited by Seif Elshimy (Phase 2): placeholder was a real person's name.
  { key: 'fullName', label: 'Full name', placeholder: 'Your name', keyboardType: 'default' },
  { key: 'age', label: 'Age', placeholder: '21', keyboardType: 'number-pad' },
  { key: 'weightKg', label: 'Weight (kg)', placeholder: '78', keyboardType: 'decimal-pad' },
  { key: 'heightCm', label: 'Height (cm)', placeholder: '178', keyboardType: 'decimal-pad' },
];

export default function ProfileScreen() {
  const vm = useProfileViewModel();

  if (vm.isLoading) {
    return <LoadingState message="Loading your fitness profile…" />;
  }
  if (vm.error) {
    return <ErrorState message={vm.error} onRetry={() => void vm.reload()} />;
  }
  if (vm.isEmpty || !vm.form) {
    return (
      <EmptyState
        icon="body-outline"
        title="No fitness profile yet"
        message="Load your profile to work out your daily targets."
        actionLabel="Load profile"
        onAction={() => void vm.reload()}
      />
    );
  }

  const { form } = vm;
  const hasRestrictions = form.dietaryRestrictions.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ScreenHeader
          title="Fitness profile"
          subtitle="Your stats drive your targets and your loot"
          right={<Tag label={classFor(form.goal).toUpperCase()} color={colors.accent} />}
        />

        {vm.targets ? <MacroTargetCard targets={vm.targets} goal={form.goal} /> : null}

        <PixelCard>
          <SectionHeader title="Biometrics" />
          {FIELDS.map((field) => (
            <FormField
              key={field.key}
              label={field.label}
              value={form[field.key]}
              onChangeText={(value) => vm.updateField(field.key, value)}
              placeholder={field.placeholder}
              keyboardType={field.keyboardType}
              autoCapitalize={field.key === 'fullName' ? 'words' : 'none'}
              error={vm.errors[field.key]}
            />
          ))}
        </PixelCard>

        <PixelCard borderColor={colors.violet}>
          <SectionHeader title="Your class" />
          <Text style={[typography.body, styles.hint]}>
            Pick the goal you are training for. It changes your targets and what the shop
            recommends.
          </Text>
          <View style={styles.chips}>
            {GOALS.map((goal) => (
              <SelectChip
                key={goal}
                label={GOAL_LABELS[goal]}
                selected={form.goal === goal}
                onPress={() => vm.setGoal(goal)}
                color={colors.violetSoft}
              />
            ))}
          </View>
        </PixelCard>

        <PixelCard>
          <SectionHeader title="Activity level" />
          <View style={styles.chips}>
            {ACTIVITY_LEVELS.map((level) => (
              <SelectChip
                key={level}
                label={ACTIVITY_LABELS[level]}
                selected={form.activityLevel === level}
                onPress={() => vm.setActivityLevel(level)}
              />
            ))}
          </View>
        </PixelCard>

        <PixelCard>
          <SectionHeader title="Dietary restrictions" />
          <View style={styles.chips}>
            {RESTRICTIONS.map((restriction) => (
              <SelectChip
                key={restriction}
                label={RESTRICTION_LABELS[restriction]}
                selected={
                  restriction === 'none'
                    ? !hasRestrictions
                    : form.dietaryRestrictions.includes(restriction)
                }
                onPress={() => vm.toggleRestriction(restriction)}
              />
            ))}
          </View>
        </PixelCard>

        {vm.confirmation ? (
          <PixelCard borderColor={colors.success} backgroundColor={colors.successSoft}>
            <View style={styles.feedbackRow} accessibilityLiveRegion="polite">
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={[styles.feedbackText, styles.ok]}>{vm.confirmation}</Text>
            </View>
          </PixelCard>
        ) : null}

        {vm.saveError ? (
          <PixelCard borderColor={colors.danger} backgroundColor={colors.dangerSoft}>
            <View style={styles.feedbackRow} accessibilityRole="alert">
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={[styles.feedbackText, styles.bad]}>{vm.saveError}</Text>
            </View>
          </PixelCard>
        ) : null}

        <PrimaryButton
          label={vm.isSaving ? 'Saving…' : 'Save profile'}
          icon="checkmark-circle-outline"
          disabled={vm.isSaving}
          onPress={() => void vm.save()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  hint: { marginBottom: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  feedbackText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13 },
  ok: { color: colors.success },
  bad: { color: colors.danger },
});
