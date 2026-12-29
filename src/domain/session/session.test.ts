import { describe, expect, it } from 'vitest';
import { createCatalog } from '../catalog/catalog.ts';
import { Session, type ActiveSession } from '../schemas/session.ts';
import { addItem } from '../workouts/workout.ts';
import { endSession, logSet, loggedSets, missingSets, nextItem, startSession, suggestResult, undoSet } from './session.ts';

const make = (id: string, unilateral = false) => ({
  id, name: id.toUpperCase(), category: 'legs' as const, equipment: ['floor' as const], metric: { kind: 'reps' as const, unilateral }, prerequisites: [],
});
const squat = make('squat');
const pistol = make('pistol', true);
const catalog = createCatalog([squat, pistol]);
const now = Date.parse('2026-12-29T12:00:00.000Z');
const workout = { id: 'treino-a', name: 'A', updatedAt: '2026-12-29T00:00:00.000Z', items: addItem(addItem([], squat, 60), pistol, 90) };
const begin = () => startSession(workout, catalog, 'sessao-1', now) as ActiveSession;
const both = (value: number) => ({ result: { kind: 'bilateral' as const, value }, rpe: null, technicalFailure: false });

describe('sessão', () => {
  it('copia nome, métrica e prescrição, para não mudar se o treino for editado', () => {
    const session = begin();
    expect(Session.parse(session)).toEqual(session);
    expect(session.items[1]).toMatchObject({ exerciseName: 'PISTOL', metric: { unilateral: true }, prescription: { restSeconds: 90 } });
  });

  it('deixa de fora exercícios que não existem mais e não começa vazia', () => {
    const only = createCatalog([squat]);
    expect(startSession(workout, only, 'sessao-1', now)?.items).toHaveLength(1);
    expect(startSession(workout, createCatalog([]), 'sessao-1', now)).toBeNull();
  });

  it('registra séries até o previsto e ignora o excesso', () => {
    let session = begin();
    for (let i = 0; i < 5; i++) session = logSet(session, 0, both(8 + i), now + i);
    expect(session.items[0]?.sets.map((s) => s.result)).toEqual([8, 9, 10].map((value) => ({ kind: 'bilateral', value })));
    expect(missingSets(session)).toBe(3);
    expect(loggedSets(session)).toBe(3);
    expect(loggedSets(undoSet(session, 0))).toBe(2);
  });

  it('segue no exercício até acabar, depois vai ao próximo pendente e volta ao que foi pulado', () => {
    let session = begin();
    expect(nextItem(session, 0)).toBe(0);
    for (let i = 0; i < 3; i++) session = logSet(session, 1, { ...both(0), result: { kind: 'unilateral', left: 5, right: 4 } }, now);
    expect(nextItem(session, 1)).toBe(0);
    for (let i = 0; i < 3; i++) session = logSet(session, 0, both(8), now);
    expect(nextItem(session, 0)).toBeNull();
  });

  it('sugere a meta na primeira série e depois repete a anterior, com os dois lados no unilateral', () => {
    const session = begin();
    const [first, second] = session.items;
    expect(first && suggestResult(first)).toEqual({ kind: 'bilateral', value: 8 });
    expect(second && suggestResult(second)).toEqual({ kind: 'unilateral', left: 8, right: 8 });
    const item = logSet(session, 1, { ...both(0), result: { kind: 'unilateral', left: 6, right: 5 } }, now).items[1];
    expect(item && suggestResult(item)).toEqual({ kind: 'unilateral', left: 6, right: 5 });
  });

  it('termina com horário nunca anterior ao início', () => {
    const ended = endSession(begin(), 'completed', now - 60_000);
    expect(ended.endedAt).toBe(ended.startedAt);
    expect(Session.safeParse(ended).success).toBe(true);
    expect(Session.safeParse({ ...ended, endedAt: '2020-01-01T00:00:00.000Z' }).success).toBe(false);
  });

  it('recusa um valor só em exercício unilateral, e término em sessão aberta', () => {
    expect(Session.safeParse(logSet(begin(), 1, both(8), now)).success).toBe(false);
    expect(Session.safeParse({ ...begin(), endedAt: '2026-12-29T13:00:00.000Z' }).success).toBe(false);
  });
});
