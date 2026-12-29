import { describe, expect, it } from 'vitest';
import { toAuthError } from './auth-errors.ts';
import { readFirebaseConfig } from './config.ts';

describe('configuração', () => {
  const env = {
    VITE_FIREBASE_API_KEY: 'k',
    VITE_FIREBASE_AUTH_DOMAIN: 'd',
    VITE_FIREBASE_PROJECT_ID: 'p',
    VITE_FIREBASE_APP_ID: 'a',
  };
  it('é opcional', () => expect(readFirebaseConfig({ MODE: 'test' })).toBeNull());
  it('lê os valores', () => {
    expect(readFirebaseConfig(env)).toEqual({
      options: { apiKey: 'k', authDomain: 'd', projectId: 'p', appId: 'a' },
      emulator: false,
    });
  });
  it('recusa configuração pela metade', () => {
    expect(() => readFirebaseConfig({ ...env, VITE_FIREBASE_APP_ID: '' })).toThrow(/VITE_FIREBASE_APP_ID/);
  });
});

it.each([
  ['auth/invalid-credential', 'invalid-credentials'],
  ['auth/email-already-in-use', 'email-in-use'],
  ['auth/network-request-failed', 'offline'],
  ['auth/novo-erro', 'unknown'],
])('traduz %s', (code, expected) => expect(toAuthError({ code }).code).toBe(expected));
it('aceita erro sem código', () => expect(toAuthError(null).code).toBe('unknown'));
