import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createCatalog, extendCatalog } from '../catalog/catalog.ts';
import type { Exercise } from '../schemas/exercise.ts';
import { Session, type SetLog } from '../schemas/session.ts';
import { Prescription, Workout, type WorkoutItem } from '../schemas/workout.ts';
import { applyTarget, changesWorkout, suggest, swapExercise, type Context, type Suggestion } from './progression.ts';

const make = (id: string, more: Partial<Exercise> = {}): Exercise => ({
  id, name: id, category: 'push', equipment: ['floor'], metric: { kind: 'reps', unilateral: false }, prerequisites: [], ...more,
});
const after = (exerciseId: string, sets = 3, value = 12) => ({ prerequisites: [{ exerciseId, sets, value }] });
const catalog = createCatalog([
  make('knee'),
  make('push', after('knee')),
  make('diamond', after('push')),
  make('ring', { ...after('push'), equipment: ['rings'] }),
  make('plank', { metric: { kind: 'hold', unilateral: false } }),
  make('pistol', { metric: { kind: 'reps', unilateral: true } }),
]);

const NOW = Date.parse('2026-12-29T12:00:00.000Z');
const DAY = 86_400_000;
const at = (daysAgo: number) => new Date(NOW - daysAgo * DAY).toISOString();
const base: Prescription = { sets: 3, min: 8, max: 12, target: 8, targetRpe: 8, restSeconds: 90 };

type Mark = number | [number, number] | { value: number; rpe?: number | null; failed?: boolean };
const toSet = (mark: Mark): SetLog => {
  const { value, rpe = 7, failed = false } = typeof mark === 'object' && !Array.isArray(mark) ? mark : { value: mark };
  return {
    result: Array.isArray(value) ? { kind: 'unilateral', left: value[0], right: value[1] } : { kind: 'bilateral', value: value as number },
    rpe, technicalFailure: failed, completedAt: at(0),
  };
};
let serial = 0;
/** Uma sessão de um exercício só. */
function did(daysAgo: number, marks: Mark[], prescription: Partial<Prescription> = {}, id = 'push', status: 'completed' | 'abandoned' = 'completed') {
  const exercise = catalog.get(id) as Exercise;
  return Session.parse({
    id: `sessao-${++serial}`, workoutId: 'treino-a', workoutName: 'A', startedAt: at(daysAgo), endedAt: at(daysAgo), status,
    items: [{ exerciseId: id, exerciseName: id, metric: exercise.metric, prescription: { ...base, ...prescription }, sets: marks.map(toSet) }],
  });
}
function ask(sessions: Session[], prescription: Partial<Prescription> = {}, { id = 'push', others = [], ...context }: Partial<Context> & { id?: string; others?: string[] } = {}) {
  const items = [id, ...others].map((exerciseId) => ({ exerciseId, prescription: { ...base, ...prescription } }));
  return suggest(items[0] as WorkoutItem, { items }, { catalog, sessions, equipment: [], now: NOW, ...context });
}
const target = (value: number, more: Partial<Prescription> = {}) => ({ ...base, ...more, target: value });

describe('regra 1: sem histórico', () => {
  it('começa pela meta do treino', () => {
    expect(ask([])).toEqual({ kind: 'start', next: base });
  });
  it('ignora sessões abandonadas, sem séries, de outro exercício ou de outra faixa', () => {
    const others = [did(1, [8, 8, 8], {}, 'push', 'abandoned'), did(1, []), did(1, [8, 8, 8], {}, 'knee'), did(1, [5, 5, 5], { min: 5, max: 8, target: 5 })];
    expect(ask(others)).toMatchObject({ kind: 'start' });
  });
  it('não opina sobre exercício que não pôde ser lido', () => {
    expect(ask([], {}, { id: 'sumiu' })).toBeNull();
  });
});

describe('regra 2: tempo sem treinar', () => {
  it('retoma a última meta depois de 21 dias, e não antes', () => {
    expect(ask([did(21, [9, 9, 9], { target: 9 })], { target: 9 })).toMatchObject({ kind: 'increase' });
    expect(ask([did(21.01, [9, 9, 9], { target: 9 })], { target: 10 })).toEqual({ kind: 'repeat', next: target(9), reason: 'stale' });
  });
  it('conta o exercício feito com outra faixa como treino recente', () => {
    expect(ask([did(2, [5, 5, 5], { min: 5, max: 8, target: 5 }), did(30, [8, 8, 8])])).toMatchObject({ kind: 'increase' });
  });
});

describe('regra 3: duas sessões ruins seguidas', () => {
  const low: Mark[] = [8, 8, 7];
  it('volta a meta ao mínimo', () => {
    expect(ask([did(1, low, { target: 10 }), did(3, low, { target: 10 })], { target: 10 })).toEqual({ kind: 'reset', next: target(8) });
  });
  it('no mínimo, sugere a variação anterior', () => {
    expect(ask([did(1, low), did(3, low)])).toEqual({ kind: 'regress', exerciseIds: ['knee'] });
  });
  it('sem variação anterior disponível, mantém no mínimo', () => {
    expect(ask([did(1, low, {}, 'knee'), did(3, low, {}, 'knee')], {}, { id: 'knee' })).toMatchObject({ kind: 'repeat', reason: 'at-min' });
    expect(ask([did(1, low), did(3, low)], {}, { others: ['knee'] })).toMatchObject({ kind: 'repeat', reason: 'at-min' });
  });
  it('não insiste depois que a meta já voltou ao mínimo', () => {
    expect(ask([did(1, low, { target: 10 }), did(3, low, { target: 10 })])).toMatchObject({ kind: 'repeat', reason: 'adjusted' });
  });
  it('uma sessão ruim só repete a meta', () => {
    expect(ask([did(1, low), did(3, [8, 8, 8])])).toMatchObject({ kind: 'repeat', reason: 'below-target', next: base });
  });
  it('falha técnica em metade das séries conta como ruim, em menos não', () => {
    const f = { value: 10, failed: true };
    const four = { sets: 4 };
    expect(ask([did(1, [f, f, 10, 10], four), did(3, [f, f, 10, 10], four)], four)).toMatchObject({ kind: 'regress' });
    expect(ask([did(1, [f, 10, 10, 10], four), did(3, [f, 10, 10, 10], four)], four)).toMatchObject({ kind: 'repeat', reason: 'form' });
  });
});

describe('regra 4: duas sessões seguidas no topo da faixa', () => {
  const top: Mark[] = [12, 12, 12];
  it('sugere as próximas variações com pré-requisitos cumpridos', () => {
    expect(ask([did(1, top), did(3, top)])).toEqual({ kind: 'advance', exerciseIds: ['diamond', 'ring'] });
  });
  it('respeita o equipamento da pessoa e o que já está no treino', () => {
    expect(ask([did(1, top), did(3, top)], {}, { equipment: ['floor'] })).toEqual({ kind: 'advance', exerciseIds: ['diamond'] });
    expect(ask([did(1, top), did(3, top)], {}, { equipment: ['floor'], others: ['diamond'] })).toMatchObject({ kind: 'increase' });
  });
  it('uma vez no topo pede para repetir', () => {
    expect(ask([did(1, top, { target: 12 })], { target: 12 })).toMatchObject({ kind: 'repeat', reason: 'once-at-max' });
  });
  it('sem esforço informado, a meta sobe mas a variação não muda', () => {
    const quiet = top.map((value) => ({ value: value as number, rpe: null }));
    expect(ask([did(1, quiet), did(3, quiet)])).toEqual({ kind: 'increase', next: target(9) });
    expect(ask([did(1, quiet, { target: 12 }), did(3, quiet, { target: 12 })], { target: 12 })).toMatchObject({ kind: 'repeat', reason: 'needs-rpe' });
  });
  it('explica o que falta quando a próxima variação ainda está bloqueada', () => {
    const range = { min: 5, max: 8, target: 8 };
    const sessions = [did(1, [8, 8, 8], range), did(3, [8, 8, 8], range)];
    expect(ask(sessions, range)).toEqual({
      kind: 'repeat', reason: 'at-max', next: { ...base, ...range },
      missing: { variationId: 'diamond', prerequisite: { exerciseId: 'push', sets: 3, value: 12 } },
    });
  });
  it('exige o pré-requisito em uma mesma sessão e sem falha técnica', () => {
    const range = { min: 5, max: 8, target: 8 };
    const atMax = [did(1, [8, 8, 8], range), did(3, [8, 8, 8], range)];
    expect(ask([...atMax, did(9, [12, 12]), did(8, [12])], range)).toMatchObject({ reason: 'at-max' });
    expect(ask([...atMax, did(9, [12, 12, { value: 12, failed: true }])], range)).toMatchObject({ reason: 'at-max' });
    expect(ask([...atMax, did(9, [12, 12, 12])], range)).toMatchObject({ kind: 'advance' });
  });
  it('fim da progressão mantém a meta no máximo', () => {
    const done = { target: 12 };
    const suggestion = ask([did(1, top, done, 'diamond'), did(3, top, done, 'diamond')], done, { id: 'diamond' });
    expect(suggestion).toEqual({ kind: 'repeat', reason: 'at-max', next: target(12) });
  });
});

describe('regra 5: meta cumprida', () => {
  it('segue o exemplo da proposta', () => {
    expect(ask([did(1, [8, 8, 9])])).toEqual({ kind: 'increase', next: target(9) });
    const hard = [8, 8, 8].map((value) => ({ value, rpe: 9 }));
    expect(ask([did(1, hard)])).toMatchObject({ kind: 'repeat', reason: 'too-hard', next: base });
  });
  it('aceita esforço igual ao alvo', () => {
    expect(ask([did(1, [{ value: 8, rpe: 8 }, 8, 8])])).toMatchObject({ kind: 'increase' });
  });
  it('não sobe de novo depois que a sugestão foi aceita', () => {
    expect(ask([did(1, [8, 8, 9])], { target: 9 })).toMatchObject({ kind: 'repeat', reason: 'adjusted' });
  });
  it.each([[10, 12], [19, 21], [20, 25], [38, 40]])('isometria sobe de %i para %i segundos', (from, to) => {
    const range = { min: 10, max: 40, target: from };
    expect(ask([did(1, [from, from, from], range, 'plank')], range, { id: 'plank' })).toMatchObject({ kind: 'increase', next: { target: to } });
  });
  it('no exercício por lado, o lado mais fraco decide', () => {
    const sides = (left: number, right: number) => ({ value: [left, right] as unknown as number });
    expect(ask([did(1, [sides(9, 8), sides(8, 9), sides(8, 8)], {}, 'pistol')], {}, { id: 'pistol' })).toMatchObject({ kind: 'increase' });
    expect(ask([did(1, [sides(9, 9), sides(12, 7), sides(9, 9)], {}, 'pistol')], {}, { id: 'pistol' })).toMatchObject({ reason: 'below-target' });
  });
});

describe('regra 6: qualquer outro caso', () => {
  it('repete quando faltaram séries', () => {
    expect(ask([did(1, [9, 9])])).toMatchObject({ kind: 'repeat', reason: 'missing-sets', next: base });
  });
  it('vale a sessão mais recente, em qualquer ordem de chegada', () => {
    expect(ask([did(5, [8, 8, 8]), did(1, [8, 8])])).toMatchObject({ reason: 'missing-sets' });
  });
  it('funciona com exercício próprio, que não tem variações', () => {
    const own = extendCatalog(createCatalog([]), [make('push')]);
    expect(ask([did(1, [12, 12, 12], { target: 12 }), did(2, [12, 12, 12], { target: 12 })], { target: 12 }, { catalog: own })).toMatchObject({ reason: 'at-max' });
  });
});

describe('aplicação', () => {
  const items = ['push', 'plank'].map((exerciseId) => ({ exerciseId, prescription: base }));
  it('muda só a meta do exercício', () => {
    expect(applyTarget(items, 'push', target(9))).toEqual([{ exerciseId: 'push', prescription: target(9) }, items[1]]);
  });
  it('troca no mesmo lugar e guarda séries, esforço e descanso', () => {
    const custom = [{ exerciseId: 'push', prescription: { ...base, sets: 5, targetRpe: 7, restSeconds: 120, min: 10, target: 12 } }, items[1] as WorkoutItem];
    const swapped = swapExercise(custom, 'push', 'diamond', catalog);
    expect(swapped[0]).toEqual({ exerciseId: 'diamond', prescription: { sets: 5, targetRpe: 7, restSeconds: 120, min: 8, max: 12, target: 8 } });
    expect(swapped[1]).toBe(items[1]);
  });
  it('não troca por exercício repetido ou desconhecido', () => {
    expect(swapExercise(items, 'push', 'plank', catalog)).toEqual(items);
    expect(swapExercise(items, 'push', 'sumiu', catalog)).toEqual(items);
  });

  it('para qualquer histórico, a sugestão gera um treino válido e não se repete depois de aceita', () => {
    const mark = fc.record({ value: fc.integer({ min: 0, max: 15 }), rpe: fc.constantFrom(null, 7, 8, 9), failed: fc.boolean() });
    const session = fc.record({ days: fc.integer({ min: 0, max: 30 }), marks: fc.array(mark, { maxLength: 4 }), goal: fc.integer({ min: 8, max: 12 }) });
    fc.assert(
      fc.property(fc.array(session, { maxLength: 5 }), fc.integer({ min: 8, max: 12 }), (history, goal) => {
        const sessions = history.map(({ days, marks, goal }) => did(days, marks, { target: goal }));
        const context = { catalog, sessions, equipment: [], now: NOW };
        const workout = { id: 'treino-a', name: 'A', updatedAt: at(0), items: [{ exerciseId: 'push', prescription: target(goal) }] };
        const first = (items: WorkoutItem[]) => items[0] as WorkoutItem;
        const suggestion = suggest(first(workout.items), workout, context) as Suggestion;
        if ('exerciseIds' in suggestion) {
          for (const id of suggestion.exerciseIds) Workout.parse({ ...workout, items: swapExercise(workout.items, 'push', id, catalog) });
          return;
        }
        Prescription.parse(suggestion.next);
        const accepted = applyTarget(workout.items, 'push', suggestion.next);
        const again = suggest(first(accepted), { items: accepted }, context) as Suggestion;
        if (changesWorkout(suggestion, first(workout.items)) && 'next' in again) expect(changesWorkout(again, first(accepted))).toBe(false);
      }),
    );
  });
});
