import { AuthError, type AuthErrorCode } from '../../domain/ports.ts';

const codes: Record<string, AuthErrorCode> = {
  'auth/invalid-credential': 'invalid-credentials',
  'auth/wrong-password': 'invalid-credentials',
  'auth/user-not-found': 'invalid-credentials',
  'auth/user-disabled': 'invalid-credentials',
  'auth/email-already-in-use': 'email-in-use',
  'auth/weak-password': 'weak-password',
  'auth/password-does-not-meet-requirements': 'weak-password',
  'auth/invalid-email': 'invalid-email',
  'auth/network-request-failed': 'offline',
  'auth/too-many-requests': 'too-many-attempts',
};

export function toAuthError(cause: unknown): AuthError {
  const code = typeof cause === 'object' && cause !== null && 'code' in cause ? String(cause.code) : '';
  return new AuthError(codes[code] ?? 'unknown', { cause });
}
