import type { Profile } from './schemas/profile.ts';
import type { Session } from './schemas/session.ts';
import type { CustomExercise, Workout } from './schemas/workout.ts';
import type { Rest } from './timer/timer.ts';

export interface User {
  id: string;
  email: string;
}

export type AuthErrorCode =
  | 'invalid-credentials'
  | 'email-in-use'
  | 'weak-password'
  | 'invalid-email'
  | 'offline'
  | 'too-many-attempts'
  | 'unknown';

export class AuthError extends Error {
  override name = 'AuthError';
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.code = code;
  }
}

type Unsubscribe = () => void;

/** As operações rejeitam com AuthError. */
export interface AuthPort {
  subscribe(onChange: (user: User | null) => void): Unsubscribe;
  signUp(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
  /** Também apaga a cópia local dos dados da conta. */
  signOut(): Promise<void>;
}

export interface ProfileSnapshot {
  profile: Profile | null;
  /** Falso quando o servidor ainda não respondeu. Um perfil ausente pode existir lá. */
  confirmed: boolean;
  /** Falso quando há alteração local ainda não enviada. */
  synced: boolean;
}

export interface ProfileRepository {
  subscribe(userId: string, onChange: (snapshot: ProfileSnapshot) => void, onError: (error: unknown) => void): Unsubscribe;
  /** Vale no aparelho na hora. A promessa só resolve quando o servidor aceita, então não espere por ela offline. */
  save(userId: string, profile: Profile): Promise<void>;
}

export interface CollectionSnapshot<T> {
  items: T[];
  /** Registros que esta versão do app não conseguiu ler. Eles continuam guardados. */
  unreadable: number;
  confirmed: boolean;
  synced: boolean;
}

export interface Collection<T extends { id: string }> {
  subscribe(userId: string, onChange: (snapshot: CollectionSnapshot<T>) => void, onError: (error: unknown) => void): Unsubscribe;
  /** Como em ProfileRepository.save: vale no aparelho na hora. */
  save(userId: string, item: T): Promise<void>;
}

export interface RemovableCollection<T extends { id: string }> extends Collection<T> {
  remove(userId: string, id: string): Promise<void>;
}

/** Cada abertura do app pode ler este tanto de sessões, e o plano gratuito tem cota diária de leituras. */
export const HISTORY_LIMIT = 200;

export interface Backend {
  auth: AuthPort;
  profiles: ProfileRepository;
  workouts: RemovableCollection<Workout>;
  /** A assinatura entrega as HISTORY_LIMIT sessões mais recentes, em andamento ou terminadas. */
  sessions: RemovableCollection<Session>;
  /** Sem exclusão: um exercício usado em treinos é arquivado. */
  exercises: Collection<CustomExercise>;
  hasUnsentChanges(): Promise<boolean>;
  /** Aviso exibido na tela de entrada. */
  notice?: string;
}

/** Claro sempre, ou claro e escuro conforme o aparelho. */
export type Theme = 'light' | 'device';

/** Recursos e preferências do aparelho. */
export interface Device {
  /** Mantém a tela acesa até chamar a função devolvida. Nulo quando o navegador não oferece isso. */
  keepAwake: (() => () => void) | null;
  /** Chame em um toque da pessoa: o iPhone só libera som depois de um. */
  prepareSound(): void;
  ring(): void;
  /** O descanso fica só no aparelho, para continuar depois de reabrir a página. */
  loadRest(sessionId: string): Rest | null;
  saveRest(sessionId: string, rest: Rest | null): void;
  /** Sugestões ignoradas ficam só neste aparelho. */
  isIgnored(suggestion: string): boolean;
  ignore(suggestion: string): void;
  loadTheme(): Theme;
  /** Aplica na hora e guarda neste aparelho. */
  saveTheme(theme: Theme): void;
}
