import { createContext, useContext } from 'react';
import type { Backend, ProfileSnapshot, User } from '../../domain/ports.ts';
import type { Profile } from '../../domain/schemas/profile.ts';

export type ProfileState =
  | { status: 'loading' }
  /** Sem cópia local e sem resposta do servidor: não dá para saber se o perfil existe. */
  | { status: 'offline' }
  | { status: 'missing' }
  | { status: 'ready'; profile: Profile; synced: boolean }
  | { status: 'error' };

export type AccountState =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'signed-out'; backend: Backend }
  | { status: 'signed-in'; backend: Backend; user: User; profile: ProfileState };

export function toProfileState({ profile, confirmed, synced }: ProfileSnapshot): ProfileState {
  if (profile) return { status: 'ready', profile, synced };
  return { status: confirmed ? 'missing' : 'offline' };
}

export const AccountContext = createContext<AccountState>({ status: 'unavailable' });
export const useAccount = () => useContext(AccountContext);
