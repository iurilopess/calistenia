import type { Metric } from '../../domain/schemas/exercise.ts';
import type { SetLog, SetResult } from '../../domain/schemas/session.ts';
import { formatRpe } from '../workouts/describe.ts';

export const unitName = ({ kind }: Metric) => (kind === 'hold' ? 'segundos' : 'repetições');

const describeResult = (result: SetResult) =>
  result.kind === 'bilateral' ? `${result.value}` : `${result.left} esquerdo e ${result.right} direito`;

/** Ex.: "8 repetições · RPE 8,5 · forma quebrou". */
export function describeSet({ result, rpe, technicalFailure }: SetLog, metric: Metric) {
  const value = result.kind === 'bilateral' ? result.value : null;
  const unit = value === 1 ? (metric.kind === 'hold' ? 'segundo' : 'repetição') : unitName(metric);
  return [
    result.kind === 'bilateral' ? `${describeResult(result)} ${unit}` : `${describeResult(result)}, em ${unit}`,
    rpe !== null && `RPE ${formatRpe(rpe)}`,
    technicalFailure && 'forma quebrou',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function describeDuration(startedAt: string, endedAt: string) {
  const minutes = Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 60_000);
  if (minutes < 1) return 'menos de 1 min';
  const hours = Math.floor(minutes / 60);
  return [hours > 0 && `${hours} h`, (minutes % 60 > 0 || hours === 0) && `${minutes % 60} min`].filter(Boolean).join(' ');
}
