import { AuthError, type Backend, type RemovableCollection, type ProfileSnapshot, type User } from '../../domain/ports.ts';
import type { Profile } from '../../domain/schemas/profile.ts';
import type { Session } from '../../domain/schemas/session.ts';
import type { CustomExercise, Workout } from '../../domain/schemas/workout.ts';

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
    workouts: memoryCollection<Workout>(),
    sessions: memoryCollection<Session>((session) => session.status === 'in_progress'),
    exercises: memoryCollection<CustomExercise>(),
    hasUnsentChanges: async () => false,
  };
}

function memoryCollection<T extends { id: string }>(visible: (item: T) => boolean = () => true): RemovableCollection<T> {
  const data = new Map<string, Map<string, T>>();
  const listeners = new Set<() => void>();
  const of = (userId: string) => data.get(userId) ?? data.set(userId, new Map()).get(userId) ?? new Map<string, T>();
  const notify = () => listeners.forEach((listener) => listener());
  return {
    subscribe(userId, onChange) {
      const emit = () => onChange({ items: [...of(userId).values()].filter(visible), unreadable: 0, confirmed: true, synced: true });
      listeners.add(emit);
      emit();
      return () => listeners.delete(emit);
    },
    async save(userId, item) {
      of(userId).set(item.id, item);
      notify();
    },
    async remove(userId, id) {
      of(userId).delete(id);
      notify();
    },
  };
}
