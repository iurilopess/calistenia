import { useState, type FormEvent } from 'react';
import type { AuthPort } from '../../domain/ports.ts';
import { describeAuthError, MIN_PASSWORD } from './messages.ts';

type Mode = 'sign-in' | 'sign-up' | 'reset';

const titles: Record<Mode, string> = { 'sign-in': 'Entrar', 'sign-up': 'Criar conta', reset: 'Redefinir senha' };
const actions: Record<Mode, string> = { 'sign-in': 'Entrar', 'sign-up': 'Criar conta', reset: 'Enviar link' };

export function AuthForm({ auth }: { auth: AuthPort }) {
  const [mode, setMode] = useState<Mode>('sign-in');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const change = (next: Mode) => {
    setMode(next);
    setError('');
    setSent(false);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password') ?? '');
    setBusy(true);
    setError('');
    setSent(false);
    try {
      if (mode === 'sign-in') await auth.signIn(email, password);
      if (mode === 'sign-up') await auth.signUp(email, password);
      if (mode === 'reset') {
        await auth.resetPassword(email);
        setSent(true);
      }
    } catch (cause) {
      setError(describeAuthError(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="auth-title">
      <h2 id="auth-title">{titles[mode]}</h2>
      <form className="form" onSubmit={(event) => void submit(event)}>
        <label>
          E-mail
          <input id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" required />
        </label>
        {mode !== 'reset' && (
          <label>
            Senha
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
              minLength={mode === 'sign-up' ? MIN_PASSWORD : undefined}
              aria-describedby={mode === 'sign-up' ? 'password-hint' : undefined}
              required
            />
          </label>
        )}
        {mode === 'sign-up' && (
          <p id="password-hint" className="hint">
            Use pelo menos {MIN_PASSWORD} caracteres.
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {sent && <p role="status">Se houver uma conta com esse e-mail, o link chega em alguns minutos. Confira também o spam.</p>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Aguarde…' : actions[mode]}
        </button>
      </form>
      <div className="options">
        {mode !== 'sign-in' && (
          <button type="button" className="link" onClick={() => change('sign-in')}>
            Já tenho conta
          </button>
        )}
        {mode !== 'sign-up' && (
          <button type="button" className="link" onClick={() => change('sign-up')}>
            Criar conta
          </button>
        )}
        {mode === 'sign-in' && (
          <button type="button" className="link" onClick={() => change('reset')}>
            Esqueci a senha
          </button>
        )}
      </div>
    </section>
  );
}
