// Model: an app account. Every sign-up is a customer; the store owner's account
// is made an admin by hand in the Firebase console, never from the app.

export type UserRole = 'customer' | 'admin';

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface SignUpInput {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type AuthField = 'displayName' | 'email' | 'password' | 'confirmPassword';
export type AuthErrors = Partial<Record<AuthField, string>>;
