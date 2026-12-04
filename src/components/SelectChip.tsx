// Choice chip used by the fitness profile and the recommendation filters.
// Phase 2 (Mohamed Salim): square pixel style and lime selection, so it matches
// the shared Chip component instead of the old light pill.

import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, spacing } from '@/theme';
import { haptics } from '@/utils/haptics';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Optional accent for the border when the chip is not selected. */
  color?: string;
}

export function SelectChip({ label, selected, onPress, color }: Props) {
  return (
    <Pressable
      onPress={() => {
        haptics.select();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        color && !selected ? { borderColor: color } : null,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  pressed: { opacity: 0.8 },
  label: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  selectedLabel: { color: colors.accentInk },
});
