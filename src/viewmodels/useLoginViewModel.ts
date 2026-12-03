// ViewModel for the Login screen (Seif Elshimy).

import { router } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthErrors } from '@/models/user';
import { friendlyAuthError, hasErrors, validateEmail, validateLogin } from '@/utils/authValidation';
import { haptics } from '@/utils/haptics';

// After logging in, go back to where the guest was (e.g. the cart), or Home.
function leaveAuth() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function useLoginViewModel() {
  const { signIn, sendPasswordReset, startupError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<AuthErrors>({});
  const [formError, setFormError] = useState<string | null>(startupError ? friendlyAuthError(startupError) : null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (submitting) return;
    setNotice(null);
    const found = validateLogin({ email, password });
    setErrors(found);
    if (hasErrors(found)) {
      haptics.error();
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await signIn(email, password);
      haptics.success();
      leaveAuth();
    } catch (error) {
      haptics.error();
      setFormError(friendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const forgotPassword = async () => {
    const emailError = validateEmail(email);
    if (emailError) {
      setErrors({ email: 'Type your email above, then tap "Forgot password?" again.' });
      return;
    }
    try {
      await sendPasswordReset(email);
      setFormError(null);
      setNotice(`If ${email.trim()} has an account, a reset link is on its way.`);
    } catch (error) {
      setFormError(friendlyAuthError(error));
    }
  };

  return {
    email,
    password,
    errors,
    formError,
    notice,
    submitting,
    setEmail: (v: string) => {
      setEmail(v);
      if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
    },
    setPassword: (v: string) => {
      setPassword(v);
      if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
    },
    submit,
    forgotPassword,
  };
}
