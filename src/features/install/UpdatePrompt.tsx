import { useRegisterSW } from 'virtual:pwa-register/react';

/** Uma versão nova só entra quando a pessoa confirma. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <aside className="notice" aria-label="Atualização">
      <p>
        <strong>Há uma versão nova do app.</strong>
      </p>
      <button type="button" onClick={() => void updateServiceWorker(true)}>
        Atualizar
      </button>
      <button type="button" className="quiet" onClick={() => setNeedRefresh(false)}>
        Agora não
      </button>
    </aside>
  );
}
