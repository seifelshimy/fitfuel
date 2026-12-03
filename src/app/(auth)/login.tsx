// View: Login (Seif Elshimy). Only renders what useLoginViewModel gives it.

import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthShell } from '@/components/AuthShell';
import { FormField } from '@/components/FormField';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts, spacing, typography } from '@/theme';
import { useLoginViewModel } from '@/viewmodels/useLoginViewModel';

export default function LoginScreen() {
  const vm = useLoginViewModel();

  return (
    <AuthShell
      title="Player login"
      subtitle="Log in to continue your build."
      footer={
        <View style={styles.footerRow}>
          <Text style={typography.body}>New here? </Text>
          <Link href="/sign-up" replace asChild>
            <Pressable accessibilityRole="link" hitSlop={10}>
              <Text style={styles.link}>Create an account</Text>
            </Pressable>
          </Link>
        </View>
      }
    >
      <FormField
        label="Email"
        value={vm.email}
        onChangeText={vm.setEmail}
        error={vm.errors.email}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        maxLength={100}
      />
      <FormField
        label="Password"
        value={vm.password}
        onChangeText={vm.setPassword}
        error={vm.errors.password}
        placeholder="Your password"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        maxLength={64}
        onSubmitEditing={vm.submit}
        returnKeyType="go"
      />
      <Pressable onPress={vm.forgotPassword} accessibilityRole="button" hitSlop={10} style={styles.forgot}>
        <Text style={styles.link}>Forgot password?</Text>
      </Pressable>

      {vm.formError ? <FormMessage text={vm.formError} /> : null}
      {vm.notice ? <FormMessage text={vm.notice} kind="success" /> : null}

      <View style={styles.action}>
        <PrimaryButton label={vm.submitting ? 'Logging in…' : 'Log in'} icon="log-in-outline" onPress={vm.submit} disabled={vm.submitting} />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end', marginTop: spacing.md, minHeight: 32, justifyContent: 'center' },
  link: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.accent },
  action: { marginTop: spacing.xl },
  footerRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
});
