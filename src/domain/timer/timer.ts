import { z } from 'zod';

/**
 * Descanso entre séries. Guarda o instante de término em vez de contar segundos, por isso continua certo depois de
 * bloquear a tela, trocar de app ou reabrir a página. Todas as funções recebem a hora atual.
 */
export const Rest = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('running'), endsAt: z.int() }),
  z.strictObject({ status: z.literal('paused'), remainingMs: z.int().min(0) }),
]);
export type Rest = z.infer<typeof Rest>;

export const EXTRA_MS = 15_000;
/** Além disso, o fim aconteceu com o app fora da tela, e tocar o som só confundiria. */
const RING_WINDOW_MS = 3_000;

export const startRest = (seconds: number, now: number): Rest | null =>
  seconds > 0 ? { status: 'running', endsAt: now + seconds * 1000 } : null;

export const remainingMs = (rest: Rest, now: number) =>
  rest.status === 'paused' ? rest.remainingMs : Math.max(0, rest.endsAt - now);

export const pauseRest = (rest: Rest, now: number): Rest => ({ status: 'paused', remainingMs: remainingMs(rest, now) });

export const resumeRest = (rest: Rest, now: number): Rest => ({ status: 'running', endsAt: now + remainingMs(rest, now) });

/** Depois do fim, conta a partir de agora, e não do instante em que o descanso acabou. */
export const extendRest = (rest: Rest, now: number): Rest => {
  const total = remainingMs(rest, now) + EXTRA_MS;
  return rest.status === 'paused' ? { status: 'paused', remainingMs: total } : { status: 'running', endsAt: now + total };
};

/** Verdadeiro uma única vez, na atualização em que o descanso acaba com o app na tela. */
export const shouldRing = (rest: Rest, before: number, now: number) =>
  rest.status === 'running' && before < rest.endsAt && now >= rest.endsAt && now - rest.endsAt < RING_WINDOW_MS;

/** Ex.: "1:05". Arredonda para cima, para só mostrar 0:00 no fim de verdade. */
export function formatClock(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
