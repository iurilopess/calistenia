import type { Profile } from './schemas/profile.ts';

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

export interface Backend {
  auth: AuthPort;
  profiles: ProfileRepository;
  hasUnsentChanges(): Promise<boolean>;
  /** Aviso exibido na tela de entrada. */
  notice?: string;
}
