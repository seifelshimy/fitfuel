// ViewModel for the Sign-up screen (Seif Elshimy). Every new account is a customer.

import { router } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthErrors, AuthField, SignUpInput } from '@/models/user';
import { friendlyAuthError, hasErrors, validateSignUp } from '@/utils/authValidation';
import { haptics } from '@/utils/haptics';

const EMPTY: SignUpInput = { displayName: '', email: '', password: '', confirmPassword: '' };

// After logging in, go back to where the guest was (e.g. the cart), or Home.
function leaveAuth() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function useSignUpViewModel() {
  const { signUp } = useAuth();
  const [form, setForm] = useState<SignUpInput>(EMPTY);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setField = (field: AuthField, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = async () => {
    if (submitting) return;
    const found = validateSignUp(form);
    setErrors(found);
    if (hasErrors(found)) {
      haptics.error();
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await signUp(form.displayName, form.email, form.password);
      haptics.success();
      leaveAuth();
    } catch (error) {
      haptics.error();
      setFormError(friendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return { form, errors, formError, submitting, setField, submit };
}
