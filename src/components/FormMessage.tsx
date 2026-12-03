// A whole-form message box: red for errors (e.g. "Wrong email or password"),
// green for confirmations (e.g. "Reset link sent").

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, spacing } from '@/theme';

export function FormMessage({ text, kind = 'error' }: { text: string; kind?: 'error' | 'success' }) {
  const error = kind === 'error';
  return (
    <View
      style={[styles.box, error ? styles.error : styles.success]}
      accessibilityRole={error ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
    >
      <Ionicons name={error ? 'alert-circle' : 'checkmark-circle'} size={18} color={error ? colors.danger : colors.success} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 2, padding: spacing.md, marginTop: spacing.lg },
  error: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  success: { borderColor: colors.success, backgroundColor: colors.successSoft },
  text: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.ink },
});
