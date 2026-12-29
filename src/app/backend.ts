import type { Backend } from '../domain/ports.ts';
import { readFirebaseConfig } from '../infra/firebase/config.ts';

/** Escolhe o serviço de contas. O Firebase só é baixado quando está configurado. */
export function chooseBackend(env: ImportMetaEnv): (() => Promise<Backend>) | null {
  if (env.MODE === 'preview-page') {
    return async () => {
      const { createMemoryBackend } = await import('../infra/memory/backend.ts');
      return createMemoryBackend(
        'Esta é uma prévia. Crie uma conta com um e-mail e uma senha inventados. Nada é enviado, e tudo some ao fechar a página.',
      );
    };
  }
  const config = readFirebaseConfig(env);
  return (
    config &&
    (async () => {
      const { createFirebaseBackend } = await import('../infra/firebase/backend.ts');
      return createFirebaseBackend(config);
    })
  );
}
