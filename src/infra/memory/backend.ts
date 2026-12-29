import { AuthError, type Backend, type ProfileSnapshot, type User } from '../../domain/ports.ts';
import type { Profile } from '../../domain/schemas/profile.ts';

/** Guarda tudo na memória da página. Serve à prévia e aos testes de tela. */
export function createMemoryBackend(notice?: string): Backend {
  const accounts = new Map<string, { password: string; user: User }>();
  const profiles = new Map<string, Profile>();
  const authListeners = new Set<(user: User | null) => void>();
  const profileListeners = new Map<string, Set<(snapshot: ProfileSnapshot) => void>>();
  let current: User | null = null;

  const setCurrent = (user: User | null) => {
    current = user;
    authListeners.forEach((listener) => listener(user));
  };
  const read = (userId: string): ProfileSnapshot => ({
    profile: profiles.get(userId) ?? null,
    confirmed: true,
    synced: true,
  });

  return {
    ...(notice && { notice }),
    auth: {
      subscribe(onChange) {
        authListeners.add(onChange);
        onChange(current);
        return () => authListeners.delete(onChange);
      },
      async signUp(email, password) {
        if (accounts.has(email)) throw new AuthError('email-in-use');
        const user = { id: `user-${accounts.size + 1}`, email };
        accounts.set(email, { password, user });
        setCurrent(user);
      },
      async signIn(email, password) {
        const account = accounts.get(email);
        if (account?.password !== password) throw new AuthError('invalid-credentials');
        setCurrent(account.user);
      },
      async resetPassword() {},
      async signOut() {
        setCurrent(null);
      },
    },
    profiles: {
      subscribe(userId, onChange) {
        const listeners = profileListeners.get(userId) ?? new Set();
        profileListeners.set(userId, listeners.add(onChange));
        onChange(read(userId));
        return () => listeners.delete(onChange);
      },
      async save(userId, profile) {
        profiles.set(userId, profile);
        profileListeners.get(userId)?.forEach((listener) => listener(read(userId)));
      },
    },
    hasUnsentChanges: async () => false,
  };
}
