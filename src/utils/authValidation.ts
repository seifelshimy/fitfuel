// Validation for the login and sign-up forms, plus friendly wording for
// Firebase Auth errors (Seif Elshimy). Pure functions, unit tested.

import { AuthErrors, LoginInput, SignUpInput } from '@/models/user';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[A-Za-z؀-ۿ][A-Za-z؀-ۿ .'-]*$/; // English or Arabic letters

export const PASSWORD_MIN = 8;

export function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (!value) return 'Enter your email.';
  if (value.length > 100 || !EMAIL_RE.test(value)) return 'Enter a valid email, like name@example.com.';
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return 'Enter a password.';
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > 64) return 'Use 64 characters or fewer.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number.';
  return undefined;
}

export function validateDisplayName(name: string): string | undefined {
  const value = name.trim();
  if (!value) return 'Enter your name.';
  if (value.length < 2 || value.length > 40) return 'Use 2 to 40 characters.';
  if (!NAME_RE.test(value)) return 'Use letters only.';
  return undefined;
}

function clean(errors: AuthErrors): AuthErrors {
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v !== undefined)) as AuthErrors;
}

export function validateLogin(input: LoginInput): AuthErrors {
  return clean({
    email: validateEmail(input.email),
    password: input.password ? undefined : 'Enter your password.',
  });
}

export function validateSignUp(input: SignUpInput): AuthErrors {
  return clean({
    displayName: validateDisplayName(input.displayName),
    email: validateEmail(input.email),
    password: validatePassword(input.password),
    confirmPassword:
      !input.confirmPassword
        ? 'Type your password again.'
        : input.confirmPassword !== input.password
          ? "Passwords don't match."
          : undefined,
  });
}

export function hasErrors(errors: AuthErrors): boolean {
  return Object.keys(errors).length > 0;
}

// Firebase returns codes like "auth/wrong-password"; users get a plain sentence.
const AUTH_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/email-already-in-use': 'This email is already registered. Log in instead.',
  'auth/weak-password': 'That password is too weak. Use at least 8 characters with letters and numbers.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  'auth/network-request-failed': "No internet connection. Check your connection and try again.",
  'auth/user-disabled': 'This account has been disabled.',
  // Firestore refused the request: usually the security rules are not published yet.
  'permission-denied': "The server refused this request. If you just set up Firebase, publish the Firestore rules.",
  unavailable: 'The server is not reachable right now. Check your connection and try again.',
};

export function friendlyAuthError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  if (code && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code];
  if (error instanceof Error && error.name === 'FirebaseNotConfiguredError') return error.message;
  return 'Something went wrong. Please try again.';
}
