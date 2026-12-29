import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Exercise } from '../schemas/exercise.ts';
import { CustomExercise, MAX_ITEMS, Prescription, Workout, type WorkoutItem } from '../schemas/workout.ts';
import { addItem, adjust, defaultPrescription, moveItem, nextInstant, stepValue, suggestName } from './workout.ts';

const exercise = (id: string, extra: Partial<Exercise> = {}): Exercise => ({
  id, name: id, category: 'push', equipment: ['floor'], metric: { kind: 'reps', unilateral: false }, prerequisites: [], ...extra,
});
const base: Prescription = { sets: 3, min: 8, max: 12, target: 10, targetRpe: 8, restSeconds: 90 };

describe('prescrição', () => {
  it('começa válida em todas as combinações, com a meta no mínimo e o descanso do perfil', () => {
    for (const category of ['push', 'skill'] as const)
      for (const kind of ['reps', 'hold'] as const) {
        const p = defaultPrescription(exercise('abc', { category, metric: { kind, unilateral: false } }), 45);
        expect(Prescription.parse(p)).toEqual(p);
        expect(p.target).toBe(p.min);
        expect(p.restSeconds).toBe(45);
      }
  });

  it.each([
    ['mínimo acima do máximo empurra o máximo', { min: 15 }, { min: 15, max: 15, target: 15 }],
    ['máximo abaixo do mínimo puxa o mínimo', { max: 5 }, { min: 5, max: 5, target: 5 }],
    ['meta acima da faixa para no máximo', { target: 20 }, { target: 12 }],
    ['mínimo acima da meta leva a meta junto', { min: 11 }, { min: 11, max: 12, target: 11 }],
    ['séries param no limite', { sets: 11 }, { sets: 10 }],
  ])('%s', (_, patch, expected) => expect(adjust(base, patch)).toEqual({ ...base, ...expected }));

  it('continua válida depois de qualquer sequência de ajustes', () => {
    const patch = fc.oneof(
      fc.record({ min: fc.integer({ min: -5, max: 4000 }) }),
      fc.record({ max: fc.integer({ min: -5, max: 4000 }) }),
      fc.record({ target: fc.integer({ min: -5, max: 4000 }) }),
      fc.record({ sets: fc.integer({ min: -5, max: 20 }) }),
    );
    fc.assert(
      fc.property(fc.array(patch), (patches) => {
        const result = patches.reduce<Prescription>(adjust, base);
        expect(Prescription.safeParse(result).success).toBe(true);
      }),
    );
  });
});

describe('itens', () => {
  it('não repete exercício nem passa do limite', () => {
    const one = addItem([], exercise('abc'), 60);
    expect(addItem(one, exercise('abc'), 60)).toEqual(one);
    let many: WorkoutItem[] = [];
    for (let i = 0; i < MAX_ITEMS + 5; i++) many = addItem(many, exercise(`ex-${i}`), 60);
    expect(many).toHaveLength(MAX_ITEMS);
  });

  it.each([
    [0, 1, 'bac'], [2, 0, 'cab'], [0, 2, 'bca'], [0, -1, 'abc'], [2, 3, 'abc'], [9, 0, 'abc'],
  ])('move %i para %i', (from, to, expected) => expect(moveItem([...'abc'], from, to).join('')).toBe(expected));
});

describe('edição', () => {
  it.each([[20, 5, 1, 25], [20, 5, -1, 15], [1, 5, 1, 5], [7, 5, -1, 5], [8, 1, 1, 9], [8, 1, -1, 7]] as const)(
    'de %i, passo %i, sentido %i, vai para %i',
    (value, step, direction, expected) => expect(stepValue(value, step, direction)).toBe(expected),
  );

  it('a edição nova é sempre mais recente, mesmo com o relógio atrasado', () => {
    const now = Date.parse('2026-01-01T00:00:00.000Z');
    expect(nextInstant(undefined, now)).toBe('2026-01-01T00:00:00.000Z');
    expect(nextInstant('2025-01-01T00:00:00.000Z', now)).toBe('2026-01-01T00:00:00.000Z');
    expect(nextInstant('2027-01-01T00:00:00.000Z', now)).toBe('2027-01-01T00:00:00.001Z');
  });

  it('sugere o primeiro nome livre', () => {
    expect(suggestName([])).toBe('Treino A');
    expect(suggestName(['Treino A', 'Treino C'])).toBe('Treino B');
    expect(suggestName([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l) => `Treino ${l}`))).toBe('Treino 27');
  });
});

describe('schemas', () => {
  const workout = { id: 'abc', name: 'A', updatedAt: '2026-12-29T12:00:00.000Z', items: addItem([], exercise('push-up'), 60) };
  it('recusa treino vazio, repetido ou sem nome', () => {
    expect(Workout.safeParse(workout).success).toBe(true);
    expect(Workout.safeParse({ ...workout, items: [] }).success).toBe(false);
    expect(Workout.safeParse({ ...workout, items: [...workout.items, ...workout.items] }).success).toBe(false);
    expect(Workout.safeParse({ ...workout, name: ' ' }).success).toBe(false);
  });
  it('exercício próprio não tem pré-requisitos e aceita id gerado', () => {
    const own = { ...exercise(crypto.randomUUID()), archived: false };
    expect(CustomExercise.safeParse(own).success).toBe(true);
    const chained = { ...own, prerequisites: [{ exerciseId: 'abc', sets: 1, value: 1 }] };
    expect(CustomExercise.safeParse(chained).success).toBe(false);
  });
});
