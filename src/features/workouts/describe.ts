import type { Exercise } from '../../domain/schemas/exercise.ts';
import type { Prescription } from '../../domain/schemas/workout.ts';
import { describeRest } from '../account/profile-options.ts';

/** Ex.: "3 séries de 8 a 12 repetições por lado · descanso de 1 min 30 s". */
export function describePrescription({ sets, min, max, restSeconds }: Prescription, exercise: Exercise | undefined) {
  const one = max === 1;
  const unit =
    exercise === undefined ? '' : exercise.metric.kind === 'hold' ? (one ? ' segundo' : ' segundos') : one ? ' repetição' : ' repetições';
  const range = min === max ? `${min}` : `${min} a ${max}`;
  const side = exercise?.metric.unilateral ? ' por lado' : '';
  const rest = restSeconds === 0 ? 'sem descanso' : `descanso de ${describeRest(restSeconds)}`;
  return `${sets} ${sets === 1 ? 'série' : 'séries'} de ${range}${unit}${side} · ${rest}`;
}

const decimal = new Intl.NumberFormat('pt-BR');
export const formatRpe = (rpe: number) => decimal.format(rpe);

/** De 5 a 10, de meio em meio ponto, mais o valor atual. */
export const rpeOptions = (current: number) =>
  [...new Set([...Array.from({ length: 11 }, (_, i) => 5 + i / 2), current])].sort((a, b) => a - b);
