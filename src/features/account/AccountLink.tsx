import { Link } from 'react-router';
import { useAccount } from './account.ts';

export function AccountLink() {
  const account = useAccount();
  if (account.status === 'unavailable') return null;
  const label =
    account.status === 'signed-in'
      ? account.profile.status === 'ready'
        ? account.profile.profile.displayName
        : 'Conta'
      : account.status === 'signed-out'
        ? 'Entrar'
        : 'Conta';
  return (
    <Link to="/conta" className="account-link" >
      {label}
    </Link>
  );
}
