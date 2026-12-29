import { useLibrary } from './library.ts';

const text = {
  saving: 'Salvando…',
  local: 'Salvo neste aparelho. Será enviado quando houver internet.',
  synced: 'Tudo salvo na sua conta.',
};

export function SaveStatus() {
  const { saveState } = useLibrary();
  return (
    <p className="note" role="status">
      {text[saveState]}
    </p>
  );
}
