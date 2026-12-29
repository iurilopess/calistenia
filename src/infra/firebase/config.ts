import { z } from 'zod';

const FirebaseEnv = z.object({
  VITE_FIREBASE_API_KEY: z.string().min(1),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().min(1),
  VITE_FIREBASE_PROJECT_ID: z.string().min(1),
  VITE_FIREBASE_APP_ID: z.string().min(1),
  VITE_FIREBASE_EMULATOR: z.literal('1').optional(),
});

export interface FirebaseConfig {
  options: { apiKey: string; authDomain: string; projectId: string; appId: string };
  emulator: boolean;
}

/** Sem nenhuma variável, o app funciona só com o catálogo. Configuração pela metade é erro. */
export function readFirebaseConfig(env: Record<string, unknown>): FirebaseConfig | null {
  if (!Object.keys(FirebaseEnv.shape).some((key) => env[key])) return null;
  const parsed = FirebaseEnv.safeParse(env);
  if (!parsed.success) throw new Error(`Configuração do Firebase incompleta.\n${z.prettifyError(parsed.error)}`);
  return {
    options: {
      apiKey: parsed.data.VITE_FIREBASE_API_KEY,
      authDomain: parsed.data.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: parsed.data.VITE_FIREBASE_PROJECT_ID,
      appId: parsed.data.VITE_FIREBASE_APP_ID,
    },
    emulator: parsed.data.VITE_FIREBASE_EMULATOR === '1',
  };
}
