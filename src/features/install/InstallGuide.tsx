import { useState } from 'react';
import { dismiss, needsInstallGuide, readDevice, wasDismissed } from './install.ts';

export function InstallGuide() {
  const [visible, setVisible] = useState(() => needsInstallGuide(readDevice()) && !wasDismissed());
  if (!visible) return null;
  const close = () => {
    dismiss();
    setVisible(false);
  };
  return (
    <aside className="notice" aria-label="Instalar o app">
      <p>
        <strong>Instale na Tela de Início.</strong> No Safari, toque em Compartilhar e depois em Adicionar à Tela de
        Início. O app abre em tela cheia e funciona sem internet.
      </p>
      <button type="button" onClick={close}>
        Entendi
      </button>
    </aside>
  );
}
