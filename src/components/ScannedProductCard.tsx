// Mohamed Salim: the scan result card (Phase 2 pixel restyle).
// A scanned tub is shown as "loot": a rarity-style border from its category, a
// verified / external tag, and segmented stat bars for its macros.

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { ScannedSupplement } from '@/models/fitness';
import { categoryAccent, colors, fonts, spacing, typography } from '@/theme';
import { proteinPer100Kcal, scanStats } from '@/utils/scanStats';
import { PixelBar } from './PixelBar';
import { PixelCard } from './PixelCard';
import { Tag } from './Tag';

interface Props {
  product: ScannedSupplement;
}

export function ScannedProductCard({ product }: Props) {
  const verified = product.isAuthenticFitFuelPartner;
  const accent = categoryAccent[product.category] ?? colors.violet;
  const stats = scanStats(product);
  const density = proteinPer100Kcal(product);

  return (
    <PixelCard borderColor={accent}>
      <View style={styles.tags}>
        <Tag
          label={verified ? 'VERIFIED PARTNER' : 'OPEN FOOD FACTS'}
          color={verified ? colors.success : colors.muted}
          variant={verified ? 'solid' : 'outline'}
        />
        {density !== null ? (
          <Tag label={`${density} G / 100 KCAL`} variant="outline" color={accent} />
        ) : null}
      </View>

      <View style={styles.heading}>
        <Text style={typography.label}>{product.brand}</Text>
        <Text style={typography.title}>{product.name}</Text>
        <Text style={styles.barcode}>Barcode {product.barcode}</Text>
      </View>

      <Text style={[typography.label, styles.statsLabel]}>Per serving</Text>
      {stats.map((stat) => (
        <View key={stat.label} style={styles.statRow}>
          <Text style={styles.statLabel}>{stat.label}</Text>
          <View style={styles.statBar}>
            <PixelBar
              value={stat.fill}
              segments={10}
              color={accent}
              accessibilityLabel={`${stat.label} ${stat.value}`}
            />
          </View>
          <Text style={styles.statValue}>{stat.value}</Text>
        </View>
      ))}

      {!verified ? (
        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={15} color={colors.muted} />
          <Text style={styles.noteText}>
            Macros come from the public Open Food Facts database, so they may be incomplete.
          </Text>
        </View>
      ) : null}
    </PixelCard>
  );
}

const styles = StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  heading: { gap: 2, marginBottom: spacing.md },
  barcode: { fontFamily: fonts.mono, fontSize: 12, color: colors.muted, marginTop: spacing.xs },
  statsLabel: { marginBottom: spacing.sm },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  statLabel: { width: 64, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.inkSoft },
  statBar: { flex: 1 },
  statValue: {
    width: 56,
    textAlign: 'right',
    fontFamily: fonts.pixel,
    fontSize: 14,
    color: colors.ink,
  },
  note: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  noteText: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: colors.muted, lineHeight: 17 },
});
