import type { Equipment } from '../../domain/schemas/exercise.ts';

export const equipmentNames: Record<Equipment, string> = { floor: 'Chão', bar: 'Barras', rings: 'Argolas' };

const common = [30, 45, 60, 90, 120, 180, 240];

/** Inclui o valor atual, mesmo que não seja um dos comuns. */
export const restOptions = (current: number) => [...new Set([...common, current])].sort((a, b) => a - b);

/** Ex.: "45 s", "2 min", "1 min 30 s". */
export function describeRest(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [minutes > 0 && `${minutes} min`, (rest > 0 || minutes === 0) && `${rest} s`].filter(Boolean).join(' ');
}
