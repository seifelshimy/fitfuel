// Mohamed Salim: one recommended supplement (Phase 2 pixel restyle).
// The card is "loot": its border is the category colour, the match score is a lime
// tag, and the dosage worked out from the user's body weight is the headline.

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { SupplementRecommendation } from '@/models/fitness';
import { categoryAccent, colors, fonts, spacing, typography } from '@/theme';
import { formatPrice } from '@/utils/format';
import { PixelCard } from './PixelCard';
import { Tag } from './Tag';

interface Props {
  recommendation: SupplementRecommendation;
  /** True when this supplement targets the goal saved in the fitness profile. */
  matchesBuild?: boolean;
}

export function RecommendationCard({ recommendation, matchesBuild }: Props) {
  const accent = categoryAccent[recommendation.category] ?? colors.violet;

  return (
    <PixelCard borderColor={accent} style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.topTags}>
          <Tag label={recommendation.category.toUpperCase()} color={accent} />
          {matchesBuild ? (
            <Tag label="MATCHES YOUR BUILD" variant="outline" color={colors.accent} />
          ) : null}
        </View>
        <Tag label={`${recommendation.matchScore}%`} color={colors.accent} />
      </View>

      <View style={styles.heading}>
        <Text style={typography.label}>{recommendation.brand}</Text>
        <Text style={typography.subtitle}>{recommendation.name}</Text>
      </View>

      <View style={styles.priceRow}>
        <Text style={styles.price}>{formatPrice(recommendation.price)}</Text>
      </View>

      <View style={styles.dosage}>
        <Ionicons name="flask-outline" size={16} color={accent} />
        <View style={styles.dosageText}>
          <Text style={styles.dosageValue}>{recommendation.recommendedDosage}</Text>
          <Text style={typography.caption}>{recommendation.baseServingNote}</Text>
        </View>
      </View>

      {recommendation.tags.length ? (
        <View style={styles.tags}>
          {recommendation.tags.map((tag) => (
            <Tag key={tag} label={tag.toUpperCase()} variant="outline" color={colors.inkSoft} />
          ))}
        </View>
      ) : null}

      <Text style={typography.body}>{recommendation.reason}</Text>
    </PixelCard>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  topTags: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  heading: { gap: 2, marginTop: spacing.md },
  priceRow: { marginTop: spacing.sm },
  price: { fontFamily: fonts.pixel, fontSize: 20, color: colors.gold },
  dosage: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  dosageText: { flex: 1 },
  dosageValue: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.md },
});
