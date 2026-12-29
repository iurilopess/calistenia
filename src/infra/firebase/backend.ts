import { FirebaseError, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  CACHE_SIZE_UNLIMITED,
  clearIndexedDbPersistence,
  connectFirestoreEmulator,
  doc,
  initializeFirestore,
  limit,
  onSnapshot,
  orderBy,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
  waitForPendingWrites,
} from 'firebase/firestore';
import { HISTORY_LIMIT, type Backend } from '../../domain/ports.ts';
import { Profile } from '../../domain/schemas/profile.ts';
import { Session } from '../../domain/schemas/session.ts';
import { CustomExercise, Workout } from '../../domain/schemas/workout.ts';
import { toAuthError } from './auth-errors.ts';
import { firestoreCollection } from './collection.ts';
import type { FirebaseConfig } from './config.ts';
import { releaseStorageOnFreeze } from './page-freeze.ts';

const CLEAR_KEY = 'clear-local-data';
const PENDING_TIMEOUT_MS = 1500;

export async function createFirebaseBackend({ options, emulator }: FirebaseConfig): Promise<Backend> {
  releaseStorageOnFreeze(() => location.reload());
  const app = initializeApp(options);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = initializeFirestore(app, {
    // No WebKit, o motor do Safari, o modo padrão deixava gravações presas sem chegar ao servidor.
    experimentalForceLongPolling: true,
    localCache: persistentLocalCache({
      cacheSizeBytes: CACHE_SIZE_UNLIMITED,
      tabManager: persistentMultipleTabManager(),
    }),
  });
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  auth.languageCode = 'pt-BR';

  // A cópia local só pode ser apagada antes de o banco abrir, por isso a limpeza da saída termina aqui.
  // Com o app aberto em outra aba ela falha, e a marca fica para a próxima abertura.
  if (localStorage.getItem(CLEAR_KEY)) {
    await clearIndexedDbPersistence(db).then(
      () => localStorage.removeItem(CLEAR_KEY),
      () => undefined,
    );
  }

  const run = async (operation: Promise<unknown>) => {
    try {
      await operation;
    } catch (error) {
      throw toAuthError(error);
    }
  };

  return {
    auth: {
      subscribe(onChange) {
        let signedIn = false;
        return onAuthStateChanged(auth, (user) => {
          if (!user && signedIn) {
            // Vale também para a saída feita em outra aba.
            localStorage.setItem(CLEAR_KEY, '1');
            location.reload();
            return;
          }
          signedIn = user !== null;
          onChange(user && { id: user.uid, email: user.email ?? '' });
        });
      },
      signUp: (email, password) => run(createUserWithEmailAndPassword(auth, email, password)),
      signIn: (email, password) => run(signInWithEmailAndPassword(auth, email, password)),
      resetPassword: (email) =>
        run(
          sendPasswordResetEmail(auth, email).catch((error: unknown) => {
            // Não revela que o e-mail não tem conta.
            if (!(error instanceof FirebaseError && error.code === 'auth/user-not-found')) throw error;
          }),
        ),
      signOut: () => run(signOut(auth)),
    },

    profiles: {
      subscribe: (userId, onChange, onError) =>
        onSnapshot(
          doc(db, 'users', userId),
          { includeMetadataChanges: true },
          (snapshot) => {
            const parsed = Profile.nullable().safeParse(snapshot.data()?.profile ?? null);
            if (!parsed.success) {
              onError(parsed.error);
              return;
            }
            onChange({
              profile: parsed.data,
              confirmed: !snapshot.metadata.fromCache,
              synced: !snapshot.metadata.hasPendingWrites,
            });
          },
          onError,
        ),
      save: (userId, profile) =>
        setDoc(doc(db, 'users', userId), { profile: Profile.parse(profile), updatedAt: serverTimestamp() }),
    },

    workouts: firestoreCollection(db, 'workouts', Workout),
    sessions: firestoreCollection(db, 'sessions', Session, orderBy('startedAt', 'desc'), limit(HISTORY_LIMIT)),
    exercises: firestoreCollection(db, 'exercises', CustomExercise),

    hasUnsentChanges: () =>
      Promise.race([
        waitForPendingWrites(db).then(() => false),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(true), PENDING_TIMEOUT_MS)),
      ]),
  };
}
