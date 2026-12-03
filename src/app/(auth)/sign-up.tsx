// View: Sign up (Seif Elshimy). Only renders what useSignUpViewModel gives it.

import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthShell } from '@/components/AuthShell';
import { FormField } from '@/components/FormField';
import { FormMessage } from '@/components/FormMessage';
import { PrimaryButton } from '@/components/PrimaryButton';
import { colors, fonts, spacing, typography } from '@/theme';
import { PASSWORD_MIN } from '@/utils/authValidation';
import { useSignUpViewModel } from '@/viewmodels/useSignUpViewModel';

export default function SignUpScreen() {
  const vm = useSignUpViewModel();

  return (
    <AuthShell
      title="New player"
      subtitle="Create your account to save your stack, orders and quests."
      footer={
        <View style={styles.footerRow}>
          <Text style={typography.body}>Already have an account? </Text>
          <Link href="/login" replace asChild>
            <Pressable accessibilityRole="link" hitSlop={10}>
              <Text style={styles.link}>Log in</Text>
            </Pressable>
          </Link>
        </View>
      }
    >
      <FormField
        label="Name"
        value={vm.form.displayName}
        onChangeText={(v) => vm.setField('displayName', v)}
        error={vm.errors.displayName}
        placeholder="Your name"
        autoComplete="name"
        textContentType="name"
        maxLength={40}
      />
      <FormField
        label="Email"
        value={vm.form.email}
        onChangeText={(v) => vm.setField('email', v)}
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
        value={vm.form.password}
        onChangeText={(v) => vm.setField('password', v)}
        error={vm.errors.password}
        placeholder={`${PASSWORD_MIN}+ characters, letters + numbers`}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        maxLength={64}
      />
      <FormField
        label="Confirm password"
        value={vm.form.confirmPassword}
        onChangeText={(v) => vm.setField('confirmPassword', v)}
        error={vm.errors.confirmPassword}
        placeholder="Type it again"
        secureTextEntry
        autoComplete="new-password"
        maxLength={64}
        onSubmitEditing={vm.submit}
        returnKeyType="go"
      />

      {vm.formError ? <FormMessage text={vm.formError} /> : null}

      <View style={styles.action}>
        <PrimaryButton
          label={vm.submitting ? 'Creating account…' : 'Create account'}
          icon="person-add-outline"
          onPress={vm.submit}
          disabled={vm.submitting}
        />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  link: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.accent },
  action: { marginTop: spacing.xl },
  footerRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
});
