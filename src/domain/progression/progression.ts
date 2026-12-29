import type { Catalog } from '../catalog/catalog.ts';
import type { Equipment, Metric, Prerequisite } from '../schemas/exercise.ts';
import type { Session, SessionItem, SetLog } from '../schemas/session.ts';
import type { Prescription, Workout, WorkoutItem } from '../schemas/workout.ts';
import { defaultPrescription } from '../workouts/workout.ts';
import { progression } from './config.ts';

export type RepeatReason =
  | 'stale' // muito tempo sem treinar
  | 'adjusted' // a meta já mudou depois da última vez
  | 'missing-sets'
  | 'below-target'
  | 'form'
  | 'too-hard'
  | 'at-min' // difícil, mas já no mínimo e sem variação anterior
  | 'once-at-max' // falta repetir o topo da faixa
  | 'needs-rpe' // no topo, mas sem esforço informado
  | 'at-max'; // no topo, sem próxima variação liberada

/** O que falta para liberar uma próxima variação. */
export interface Missing {
  variationId: string;
  prerequisite: Prerequisite;
}

export type Suggestion =
  | { kind: 'start' | 'increase' | 'reset'; next: Prescription }
  | { kind: 'repeat'; next: Prescription; reason: RepeatReason; missing?: Missing }
  | { kind: 'advance' | 'regress'; exerciseIds: string[] };

export interface Context {
  catalog: Catalog;
  sessions: readonly Session[];
  /** Vazio quando não se sabe onde a pessoa treina: nada é excluído por isso. */
  equipment: readonly Equipment[];
  now: number;
}

const DAY = 86_400_000;

/** Primeira regra que servir, na ordem da proposta. Nulo quando o exercício não pôde ser lido. */
export function suggest(item: WorkoutItem, workout: Pick<Workout, 'items'>, context: Context): Suggestion | null {
  const { catalog, equipment, now } = context;
  const exercise = catalog.get(item.exerciseId);
  if (!exercise) return null;
  const current = item.prescription;

  const all = context.sessions
    .filter((session) => session.status === 'completed')
    .flatMap((session) =>
      session.items
        .filter((done) => done.exerciseId === item.exerciseId && done.sets.length > 0)
        .map((done) => ({ done, at: Date.parse(session.endedAt) })),
    )
    .sort((a, b) => b.at - a.at);
  const sameRange = all
    .map(({ done }) => done)
    .filter(({ prescription }) => prescription.min === current.min && prescription.max === current.max);
  const [last, previous] = sameRange;
  const latest = all[0];
  if (!last || !latest) return { kind: 'start', next: current };

  const repeat = (reason: RepeatReason, target = current.target, missing?: Missing): Suggestion => ({
    kind: 'repeat',
    next: { ...current, target },
    reason,
    ...(missing && { missing }),
  });
  /** Só variações que a pessoa consegue fazer e que ainda não estão no treino. */
  const usable = (id: string) => {
    const variation = catalog.get(id);
    return (
      variation !== undefined &&
      !workout.items.some((other) => other.exerciseId === id) &&
      (equipment.length === 0 || variation.equipment.some((option) => equipment.includes(option)))
    );
  };

  if (now - latest.at > progression.staleDays * DAY) return repeat('stale', last.prescription.target);

  const changed = last.prescription.target !== current.target;

  if (previous && isBad(last) && isBad(previous)) {
    if (changed) return repeat('adjusted');
    if (current.target > current.min) return { kind: 'reset', next: { ...current, target: current.min } };
    const easier = exercise.prerequisites.map(({ exerciseId }) => exerciseId).filter(usable);
    return easier.length > 0 ? { kind: 'regress', exerciseIds: easier } : repeat('at-min');
  }

  const variations = catalog.next(exercise.id).filter(({ id }) => usable(id));
  const pending = (variationId: string) =>
    catalog.get(variationId)?.prerequisites.find((prerequisite) => !isMet(prerequisite, context.sessions));
  if (previous && isAtTop(last) && isAtTop(previous)) {
    const ready = variations.filter(({ id }) => !pending(id)).map(({ id }) => id);
    if (ready.length > 0) return { kind: 'advance', exerciseIds: ready };
  }

  if (changed) return repeat('adjusted');
  const obstacle = whyNotMet(last);
  if (obstacle) return repeat(obstacle);
  if (current.target < current.max) return { kind: 'increase', next: { ...current, target: raise(current, exercise.metric) } };

  if (last.sets.some((set) => set.rpe === null)) return repeat('needs-rpe');
  if (!previous || !isAtTop(previous)) return repeat('once-at-max');
  const blocked = variations[0];
  const prerequisite = blocked && pending(blocked.id);
  return repeat('at-max', current.target, prerequisite && { variationId: blocked.id, prerequisite });
}

/** Verdadeiro quando aceitar a sugestão muda o treino. */
export const changesWorkout = (suggestion: Suggestion, item: WorkoutItem) =>
  'exerciseIds' in suggestion || suggestion.next.target !== item.prescription.target;

export const applyTarget = (items: readonly WorkoutItem[], exerciseId: string, next: Prescription): WorkoutItem[] =>
  items.map((item) => (item.exerciseId === exerciseId ? { exerciseId, prescription: next } : item));

/** Troca no mesmo lugar do treino. A faixa volta ao padrão da nova variação; séries, esforço e descanso continuam. */
export function swapExercise(items: readonly WorkoutItem[], from: string, to: string, catalog: Catalog): WorkoutItem[] {
  const exercise = catalog.get(to);
  if (!exercise || items.some((item) => item.exerciseId === to)) return [...items];
  return items.map((item) => {
    if (item.exerciseId !== from) return item;
    const { sets, targetRpe, restSeconds } = item.prescription;
    return { exerciseId: to, prescription: { ...defaultPrescription(exercise, restSeconds), sets, targetRpe } };
  });
}

/** O lado mais fraco decide. */
const valueOf = ({ result }: SetLog) => (result.kind === 'bilateral' ? result.value : Math.min(result.left, result.right));

const isBad = ({ sets, prescription }: SessionItem) =>
  sets.some((set) => valueOf(set) < prescription.min) || sets.filter((set) => set.technicalFailure).length * 2 >= sets.length;

const isAtTop = ({ sets, prescription }: SessionItem) =>
  sets.length >= prescription.sets &&
  sets.every((set) => valueOf(set) >= prescription.max && !set.technicalFailure && set.rpe !== null && set.rpe <= prescription.targetRpe);

function whyNotMet({ sets, prescription }: SessionItem): RepeatReason | null {
  if (sets.length < prescription.sets) return 'missing-sets';
  if (sets.some((set) => valueOf(set) < prescription.target)) return 'below-target';
  if (sets.some((set) => set.technicalFailure)) return 'form';
  // Sem esforço informado, a meta ainda sobe.
  if (sets.some((set) => set.rpe !== null && set.rpe > prescription.targetRpe)) return 'too-hard';
  return null;
}

function raise({ target, max }: Prescription, { kind }: Metric): number {
  const { hold, reps } = progression;
  const step = kind === 'reps' ? reps : target < hold.threshold ? hold.below : hold.from;
  return Math.min(max, target + step);
}

const isMet = ({ exerciseId, sets, value }: Prerequisite, sessions: readonly Session[]) =>
  sessions.some(
    (session) =>
      session.status === 'completed' &&
      session.items.some(
        (item) =>
          item.exerciseId === exerciseId && item.sets.filter((set) => valueOf(set) >= value && !set.technicalFailure).length >= sets,
      ),
  );
