import { useState } from 'react';
import { Link } from 'react-router';
import type { Profile } from '../../domain/schemas/profile.ts';
import { useAccount, type AccountState } from './account.ts';
import { AuthForm } from './AuthForm.tsx';
import { describeRest, equipmentNames } from './profile-options.ts';
import { ProfileForm } from './ProfileForm.tsx';

export function AccountPage() {
  const account = useAccount();
  return (
    <main>
      <title>Conta · Calistenia</title>
      <header className="hero">
        <nav aria-label="Navegação">
          <Link to="/" className="back">
            Exercícios
          </Link>
        </nav>
        <h1>Conta</h1>
        {account.status === 'signed-in' && <p>{account.user.email}</p>}
      </header>
      <Content account={account} />
    </main>
  );
}

function Content({ account }: { account: AccountState }) {
  switch (account.status) {
    case 'unavailable':
      return <p className="empty">As contas ainda não estão disponíveis. O catálogo funciona sem elas.</p>;
    case 'loading':
      return <p className="empty" role="status">Carregando…</p>;
    case 'error':
      return <p className="empty" role="alert">Não foi possível abrir sua conta. Feche e abra o app para tentar de novo.</p>;
    case 'signed-out':
      return (
        <>
          <p className="intro">
            {account.backend.notice ??
              'Com uma conta, seu perfil acompanha você em outros aparelhos. O primeiro acesso precisa de internet.'}
          </p>
          <AuthForm auth={account.backend.auth} />
        </>
      );
    case 'signed-in':
      return <SignedIn key={account.user.id} account={account} />;
  }
}

function SignedIn({ account }: { account: Extract<AccountState, { status: 'signed-in' }> }) {
  const { backend, user, profile } = account;
  const [editing, setEditing] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const save = (next: Profile) => {
    setSaveFailed(false);
    setEditing(false);
    // Sem esperar: offline, a promessa só resolve quando a conexão voltar.
    backend.profiles.save(user.id, next).catch((error: unknown) => {
      console.error(error);
      setSaveFailed(true);
    });
  };

  return (
    <>
      {saveFailed && (
        <p className="empty error" role="alert">
          O perfil não foi salvo. Tente de novo.
        </p>
      )}
      {profile.status === 'loading' && <p className="empty" role="status">Carregando perfil…</p>}
      {profile.status === 'offline' && (
        <p className="empty" role="status">
          Conecte-se à internet para carregar seu perfil neste aparelho.
        </p>
      )}
      {profile.status === 'error' && <p className="empty" role="alert">Não foi possível carregar seu perfil.</p>}
      {profile.status === 'missing' && (
        <section aria-labelledby="profile-title">
          <h2 id="profile-title">Complete seu perfil</h2>
          <ProfileForm initial={null} onSave={save} />
        </section>
      )}
      {profile.status === 'ready' && editing && (
        <section aria-labelledby="profile-title">
          <h2 id="profile-title">Editar perfil</h2>
          <ProfileForm initial={profile.profile} onSave={save} onCancel={() => setEditing(false)} />
        </section>
      )}
      {profile.status === 'ready' && !editing && (
        <section aria-labelledby="profile-title">
          <h2 id="profile-title">{profile.profile.displayName}</h2>
          <dl className="details">
            <dt>Onde treina</dt>
            <dd>{profile.profile.equipment.map((item) => equipmentNames[item]).join(', ')}</dd>
            <dt>Descanso padrão</dt>
            <dd>{describeRest(profile.profile.defaultRestSeconds)}</dd>
          </dl>
          <p className="note" role="status">
            {profile.synced ? 'Tudo salvo na sua conta.' : 'Salvo neste aparelho. Será enviado quando houver internet.'}
          </p>
          <button type="button" className="secondary" onClick={() => setEditing(true)}>
            Editar perfil
          </button>
        </section>
      )}
      <SignOut account={account} />
    </>
  );
}

function SignOut({ account: { backend } }: { account: Extract<AccountState, { status: 'signed-in' }> }) {
  const [step, setStep] = useState<'idle' | 'checking' | 'confirm' | 'failed'>('idle');

  const leave = () => backend.auth.signOut().catch(() => setStep('failed'));
  const start = async () => {
    setStep('checking');
    if (await backend.hasUnsentChanges()) setStep('confirm');
    else await leave();
  };

  if (step === 'confirm') {
    return (
      <section aria-label="Confirmar saída">
        <p role="alert">Há alterações que ainda não foram enviadas. Se você sair agora, elas serão perdidas.</p>
        <div className="options">
          <button type="button" className="secondary" onClick={() => setStep('idle')}>
            Continuar na conta
          </button>
          <button type="button" className="link" onClick={() => void leave()}>
            Sair e perder as alterações
          </button>
        </div>
      </section>
    );
  }
  return (
    <section aria-label="Sair">
      {step === 'failed' && (
        <p role="alert" className="error">
          Não foi possível sair. Tente de novo.
        </p>
      )}
      <button type="button" className="link" disabled={step === 'checking'} onClick={() => void start()}>
        Sair da conta
      </button>
      <p className="hint">Sair apaga a cópia dos seus dados neste aparelho. Eles continuam na sua conta.</p>
    </section>
  );
}
