import { useEffect, useState, type ReactNode } from 'react';
import type { Backend } from '../../domain/ports.ts';
import { AccountContext, toProfileState, type AccountState, type ProfileState } from './account.ts';

interface AccountProviderProps {
  /** Nulo quando o app foi gerado sem serviço de contas. */
  load: (() => Promise<Backend>) | null;
  children: ReactNode;
}

export function AccountProvider({ load, children }: AccountProviderProps) {
  const [state, setState] = useState<AccountState>({ status: load ? 'loading' : 'unavailable' });

  useEffect(() => {
    if (!load) return;
    let active = true;
    let stopAuth = () => {};
    let stopProfile = () => {};

    load().then(
      (backend) => {
        if (!active) return;
        stopAuth = backend.auth.subscribe((user) => {
          stopProfile();
          stopProfile = () => {};
          if (!user) {
            setState({ status: 'signed-out', backend });
            return;
          }
          const show = (profile: ProfileState) => setState({ status: 'signed-in', backend, user, profile });
          show({ status: 'loading' });
          stopProfile = backend.profiles.subscribe(
            user.id,
            (snapshot) => show(toProfileState(snapshot)),
            (error) => {
              console.error(error);
              show({ status: 'error' });
            },
          );
        });
      },
      (error: unknown) => {
        console.error(error);
        if (active) setState({ status: 'error' });
      },
    );

    return () => {
      active = false;
      stopProfile();
      stopAuth();
    };
  }, [load]);

  return <AccountContext value={state}>{children}</AccountContext>;
}
