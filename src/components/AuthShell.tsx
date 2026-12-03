// Shared frame for the Login and Sign-up screens: logo, title, the form in a
// pixel card, and a footer link. Keeps the two screens identical in style.

import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, spacing, typography } from '@/theme';
import { PixelCard } from './PixelCard';

interface Props {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: Props) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Text style={styles.logo} accessibilityRole="header">
              FIT<Text style={styles.logoAccent}>FUEL</Text>
            </Text>
            <Text style={typography.caption}>Level up your gains</Text>
          </View>
          <PixelCard borderColor={colors.violet}>
            <Text style={styles.title}>{title}</Text>
            <Text style={[typography.body, styles.subtitle]}>{subtitle}</Text>
            {children}
          </PixelCard>
          <View style={styles.footer}>{footer}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl, maxWidth: 480, width: '100%', alignSelf: 'center' },
  brand: { alignItems: 'center', gap: spacing.xs },
  logo: { fontFamily: fonts.pixel, fontSize: 40, letterSpacing: 2, color: colors.ink },
  logoAccent: { color: colors.accent },
  title: { fontFamily: fonts.pixel, fontSize: 24, color: colors.ink },
  subtitle: { marginTop: spacing.xs },
  footer: { alignItems: 'center' },
});
