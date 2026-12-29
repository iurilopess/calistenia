import type { Catalog } from '../catalog/catalog.ts';
import type { ActiveSession, EndedSession, SessionItem, SetLog, SetResult } from '../schemas/session.ts';
import type { Workout } from '../schemas/workout.ts';

/** Exercícios que não puderam ser lidos ficam de fora. Devolve null se não sobrar nenhum. */
export function startSession(workout: Workout, catalog: Catalog, id: string, now: number): ActiveSession | null {
  const items = workout.items.flatMap<SessionItem>(({ exerciseId, prescription }) => {
    const exercise = catalog.get(exerciseId);
    return exercise ? [{ exerciseId, exerciseName: exercise.name, metric: exercise.metric, prescription, sets: [] }] : [];
  });
  if (items.length === 0) return null;
  return { id, workoutId: workout.id, workoutName: workout.name, startedAt: iso(now), items, status: 'in_progress' };
}

export const isItemDone = (item: SessionItem) => item.sets.length >= item.prescription.sets;
export const missingSets = ({ items }: { items: readonly SessionItem[] }) =>
  items.reduce((total, item) => total + Math.max(0, item.prescription.sets - item.sets.length), 0);
export const loggedSets = ({ items }: { items: readonly SessionItem[] }) =>
  items.reduce((total, item) => total + item.sets.length, 0);

/** Continua no exercício atual até ele acabar, depois vai para o próximo pendente, dando a volta na lista. */
export function nextItem({ items }: { items: readonly SessionItem[] }, current: number): number | null {
  for (let step = 0; step < items.length; step++) {
    const index = (current + step) % items.length;
    const item = items[index];
    if (item && !isItemDone(item)) return index;
  }
  return null;
}

/** Ignora séries além das previstas, como em um toque duplo. */
export function logSet(session: ActiveSession, index: number, set: Omit<SetLog, 'completedAt'>, now: number): ActiveSession {
  return changeItem(session, index, (item) =>
    isItemDone(item) ? item : { ...item, sets: [...item.sets, { ...set, completedAt: iso(now) }] },
  );
}

export const undoSet = (session: ActiveSession, index: number): ActiveSession =>
  changeItem(session, index, (item) => ({ ...item, sets: item.sets.slice(0, -1) }));

/** O término nunca é anterior ao início, mesmo que o relógio do aparelho tenha voltado. */
export function endSession(session: ActiveSession, status: EndedSession['status'], now: number): EndedSession {
  return { ...session, status, endedAt: iso(Math.max(now, Date.parse(session.startedAt))) };
}

/** Ponto de partida da próxima série: o que foi feito na anterior ou, na primeira, a meta. */
export function suggestResult(item: SessionItem): SetResult {
  const { target } = item.prescription;
  return (
    item.sets.at(-1)?.result ??
    (item.metric.unilateral ? { kind: 'unilateral', left: target, right: target } : { kind: 'bilateral', value: target })
  );
}

const changeItem = (session: ActiveSession, index: number, change: (item: SessionItem) => SessionItem): ActiveSession => ({
  ...session,
  items: session.items.map((item, i) => (i === index ? change(item) : item)),
});
const iso = (now: number) => new Date(now).toISOString();
