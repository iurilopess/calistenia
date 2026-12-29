import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useLibrary } from './library.ts';

/** Mostra o conteúdo quando os dados da conta estão prontos, ou explica o que falta. */
export function LibraryGate({ purpose, children }: { purpose: string; children: ReactNode }) {
  const { status, saveFailed } = useLibrary();
  if (status === 'loading') return <p className="empty" role="status">Carregando…</p>;
  if (status === 'error') return <p className="empty" role="alert">Não foi possível carregar seus dados. Feche e abra o app para tentar de novo.</p>;
  if (status === 'signed-out') {
    return (
      <p className="empty">
        Entre na sua conta para {purpose}.<br />
        <Link to="/conta">Entrar ou criar conta</Link>
      </p>
    );
  }
  return (
    <>
      {saveFailed && (
        <p className="empty error" role="alert">
          A última alteração não foi salva. Tente de novo.
        </p>
      )}
      {children}
    </>
  );
}
