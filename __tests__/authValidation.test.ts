// Unit tests for the login / sign-up validation (Seif Elshimy, 221856).

import { describe, expect, it } from '@jest/globals';
import {
  friendlyAuthError,
  hasErrors,
  validateDisplayName,
  validateEmail,
  validateLogin,
  validatePassword,
  validateSignUp,
} from '@/utils/authValidation';

describe('validateEmail', () => {
  it('accepts a normal email, ignoring spaces around it', () => {
    expect(validateEmail('seif@fitfuel.com')).toBeUndefined();
    expect(validateEmail('  seif@fitfuel.com ')).toBeUndefined();
  });
  it('rejects empty and malformed emails', () => {
    expect(validateEmail('')).toBe('Enter your email.');
    expect(validateEmail('seif@')).toBeDefined();
    expect(validateEmail('seif.fitfuel.com')).toBeDefined();
    expect(validateEmail('seif@fitfuel')).toBeDefined();
  });
});

describe('validatePassword', () => {
  it('needs 8+ characters with a letter and a number', () => {
    expect(validatePassword('gains2026')).toBeUndefined();
    expect(validatePassword('short1')).toBe('Use at least 8 characters.');
    expect(validatePassword('onlyletters')).toBe('Use at least one letter and one number.');
    expect(validatePassword('12345678')).toBe('Use at least one letter and one number.');
    expect(validatePassword('')).toBe('Enter a password.');
  });
});

describe('validateDisplayName', () => {
  it('accepts English and Arabic names', () => {
    expect(validateDisplayName('Seif Elshimy')).toBeUndefined();
    expect(validateDisplayName('سيف')).toBeUndefined();
  });
  it('rejects empty, too short and non-letter names', () => {
    expect(validateDisplayName('  ')).toBe('Enter your name.');
    expect(validateDisplayName('S')).toBe('Use 2 to 40 characters.');
    expect(validateDisplayName('Seif123')).toBe('Use letters only.');
  });
});

describe('validateSignUp', () => {
  const good = { displayName: 'Seif', email: 'seif@fitfuel.com', password: 'gains2026', confirmPassword: 'gains2026' };

  it('has no errors for a valid form', () => {
    expect(hasErrors(validateSignUp(good))).toBe(false);
  });
  it('catches a password that does not match', () => {
    expect(validateSignUp({ ...good, confirmPassword: 'gains2027' })).toEqual({ confirmPassword: "Passwords don't match." });
  });
  it('reports every wrong field at once', () => {
    const errors = validateSignUp({ displayName: '', email: 'x', password: '1', confirmPassword: '' });
    expect(Object.keys(errors).sort()).toEqual(['confirmPassword', 'displayName', 'email', 'password']);
  });
});

describe('validateLogin', () => {
  it('only checks that both fields are filled and the email looks right', () => {
    expect(hasErrors(validateLogin({ email: 'seif@fitfuel.com', password: 'x' }))).toBe(false);
    expect(validateLogin({ email: '', password: '' })).toEqual({ email: 'Enter your email.', password: 'Enter your password.' });
  });
});

describe('friendlyAuthError', () => {
  it('turns Firebase error codes into plain sentences', () => {
    expect(friendlyAuthError({ code: 'auth/invalid-credential' })).toBe('Wrong email or password.');
    expect(friendlyAuthError({ code: 'auth/email-already-in-use' })).toMatch(/already registered/);
    expect(friendlyAuthError({ code: 'auth/network-request-failed' })).toMatch(/No internet/);
  });
  it('falls back to a general message for unknown errors', () => {
    expect(friendlyAuthError(new Error('boom'))).toBe('Something went wrong. Please try again.');
    expect(friendlyAuthError(undefined)).toBe('Something went wrong. Please try again.');
  });
});

describe('friendlyAuthError for Firestore', () => {
  it('explains a refused database request', () => {
    expect(friendlyAuthError({ code: 'permission-denied' })).toMatch(/refused/);
    expect(friendlyAuthError({ code: 'unavailable' })).toMatch(/not reachable/);
  });
});
