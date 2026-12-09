/**
 * Security & Validation Utilities for SHG Digital Record-Keeping System
 * All credential verification is handled by Firebase Authentication.
 */

export function sanitizeLookupKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-]/g, '');
}

export function sanitizeShgId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_\-]/g, '')
    .slice(0, 64);
}

export function isValidFirestoreId(value: string): boolean {
  return /^[a-zA-Z0-9_\-]{3,64}$/.test(value.trim());
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  error?: string;
} {
  if (!password || password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      error: 'Password must include both letters and at least one number.',
    };
  }
  return { valid: true };
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid login credentials. Please verify your username/email and password.';
    case 'auth/invalid-email':
      return 'The email address format is invalid.';
    case 'auth/email-already-in-use':
      return 'An account with this registered email already exists.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose at least 8 characters with letters and numbers.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a few minutes or reset your password.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact your SHG Super Admin.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and log back in before updating sensitive credentials.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). Please enable Email/Password authentication.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication service. Please check your internet connection.';
    default:
      if (msg.includes('auth/operation-not-allowed') || msg.includes('CONFIGURATION_NOT_FOUND')) {
        return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method).';
      }
      return msg || 'Authentication failed. Please try again.';
  }
}
