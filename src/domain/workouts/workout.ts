import type { Exercise, Metric } from '../schemas/exercise.ts';
import { MAX_ITEMS, type Prescription, type WorkoutItem } from '../schemas/workout.ts';

/** Isometria varia de 5 em 5 segundos. */
export const valueStep = (metric: Metric) => (metric.kind === 'hold' ? 5 : 1);

export const limits = {
  sets: { min: 1, max: 10 },
  value: { min: 1, max: 3600 },
} as const;

/** Ponto de partida de um exercício recém-adicionado. A pessoa ajusta depois. */
export function defaultPrescription({ category, metric }: Exercise, restSeconds: number): Prescription {
  const [min, max] =
    metric.kind === 'hold' ? (category === 'skill' ? [10, 20] : [20, 40]) : category === 'skill' ? [3, 6] : [8, 12];
  return { sets: 3, min, max, target: min, targetRpe: 8, restSeconds };
}

/** Próximo valor redondo acima ou abaixo. Ex.: de 1 em passos de 5, vai para 5. */
export const stepValue = (value: number, step: number, direction: 1 | -1) =>
  direction === 1 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step;

/** Aplica a mudança e move os outros valores o mínimo para manter min <= meta <= max. */
export function adjust(current: Prescription, patch: Partial<Prescription>): Prescription {
  const next = { ...current, ...patch };
  next.sets = clamp(next.sets, limits.sets.min, limits.sets.max);
  next.min = clamp(next.min, limits.value.min, limits.value.max);
  next.max = clamp(next.max, limits.value.min, limits.value.max);
  if (next.min > next.max) {
    if (patch.max !== undefined && patch.min === undefined) next.min = next.max;
    else next.max = next.min;
  }
  next.target = clamp(next.target, next.min, next.max);
  return next;
}

export function addItem(items: readonly WorkoutItem[], exercise: Exercise, restSeconds: number): WorkoutItem[] {
  if (items.length >= MAX_ITEMS || items.some((item) => item.exerciseId === exercise.id)) return [...items];
  return [...items, { exerciseId: exercise.id, prescription: defaultPrescription(exercise, restSeconds) }];
}

export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const moved = items[from];
  if (moved === undefined || to < 0 || to >= items.length) return [...items];
  const rest = items.filter((_, index) => index !== from);
  return [...rest.slice(0, to), moved, ...rest.slice(to)];
}

/** Instante da edição, sempre depois da anterior, mesmo que o relógio deste aparelho esteja atrasado. */
export function nextInstant(previous: string | undefined, now: number): string {
  return new Date(previous === undefined ? now : Math.max(now, Date.parse(previous) + 1)).toISOString();
}

/** "Treino A", "Treino B"… o primeiro que ainda não existe. */
export function suggestName(used: readonly string[]): string {
  const taken = new Set(used);
  for (let i = 0; ; i++) {
    const name = `Treino ${i < 26 ? String.fromCharCode(65 + i) : i + 1}`;
    if (!taken.has(name)) return name;
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
