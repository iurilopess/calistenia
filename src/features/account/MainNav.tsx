import { NavLink } from 'react-router';
import { useAccount } from './account.ts';

/** Navegação das telas principais. Sem serviço de contas, só o catálogo existe. */
export function MainNav() {
  const account = useAccount();
  const name =
    account.status === 'signed-out'
      ? 'Entrar'
      : account.status === 'signed-in' && account.profile.status === 'ready'
        ? account.profile.profile.displayName
        : 'Conta';
  return (
    <nav aria-label="Principal" className="main-nav">
      <NavLink to="/" end>
        Exercícios
      </NavLink>
      {account.status !== 'unavailable' && (
        <>
          <NavLink to="/treinos">Treinos</NavLink>
          <NavLink to="/historico">Histórico</NavLink>
          <NavLink to="/conta">{name}</NavLink>
        </>
      )}
    </nav>
  );
}
