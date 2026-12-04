// Mohamed Salim: the BMI + daily targets card on the fitness profile.
// Phase 2 restyle: dark PixelCard, pixel numbers and a segmented bar per target,
// so the profile reads like a character sheet. Every colour comes from @/theme.

import { StyleSheet, Text, View } from 'react-native';
import { BmiCategory, DailyTargets, FitnessGoal } from '@/models/fitness';
import { colors, fonts, spacing, typography } from '@/theme';
import { targetBars } from '@/utils/fitnessCalculator';
import { classFor } from '@/utils/loot';
import { PixelBar } from './PixelBar';
import { PixelCard } from './PixelCard';
import { Tag } from './Tag';

/** Each BMI band gets a theme colour; nothing is hard-coded. */
const BMI_COLORS: Record<BmiCategory, string> = {
  Underweight: colors.violetSoft,
  Normal: colors.accent,
  Overweight: colors.warning,
  Obese: colors.danger,
};

interface Props {
  targets: DailyTargets;
  /** The profile goal, shown as the player's "class". */
  goal?: FitnessGoal;
}

export function MacroTargetCard({ targets, goal }: Props) {
  const bmiColor = BMI_COLORS[targets.bmiCategory];
  const bars = targetBars(targets);

  return (
    <PixelCard borderColor={colors.accent}>
      <View style={styles.header}>
        <View>
          <Text style={typography.label}>BMI</Text>
          <Text style={styles.bmi}>{targets.bmi.toFixed(1)}</Text>
        </View>
        <View style={styles.headerTags}>
          <Tag label={targets.bmiCategory.toUpperCase()} color={bmiColor} />
          {goal ? <Tag label={classFor(goal).toUpperCase()} variant="outline" color={colors.violetSoft} /> : null}
        </View>
      </View>

      <Text style={[typography.label, styles.barsLabel]}>Daily targets</Text>
      {bars.map((bar) => (
        <View key={bar.label} style={styles.row}>
          <Text style={styles.rowLabel}>{bar.label}</Text>
          <View style={styles.rowBar}>
            <PixelBar
              value={bar.fill}
              segments={12}
              color={colors.accent}
              accessibilityLabel={`${bar.label} target ${bar.value}`}
            />
          </View>
          <Text style={styles.rowValue}>{bar.value}</Text>
        </View>
      ))}
    </PixelCard>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerTags: { alignItems: 'flex-end', gap: spacing.xs },
  bmi: { fontFamily: fonts.pixel, fontSize: 40, lineHeight: 44, color: colors.ink },
  barsLabel: { marginTop: spacing.lg, marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  rowLabel: { width: 64, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.inkSoft },
  rowBar: { flex: 1 },
  rowValue: {
    width: 78,
    textAlign: 'right',
    fontFamily: fonts.pixel,
    fontSize: 14,
    color: colors.gold,
  },
});
