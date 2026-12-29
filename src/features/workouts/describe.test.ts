import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../domain/schemas/exercise.ts';
import { describePrescription, formatRpe, rpeOptions } from './describe.ts';

const exercise = (kind: 'reps' | 'hold', unilateral = false): Exercise => ({
  id: 'abc', name: 'A', category: 'push', equipment: ['floor'], metric: { kind, unilateral }, prerequisites: [],
});
const base = { sets: 3, min: 8, max: 12, target: 8, targetRpe: 8, restSeconds: 90 };

describe('descrição do treino', () => {
  it.each([
    [base, exercise('reps'), '3 séries de 8 a 12 repetições · descanso de 1 min 30 s'],
    [{ ...base, sets: 1, min: 20, max: 20, restSeconds: 0 }, exercise('hold', true), '1 série de 20 segundos por lado · sem descanso'],
    [{ ...base, min: 1, max: 1 }, exercise('reps'), '3 séries de 1 repetição · descanso de 1 min 30 s'],
    [base, undefined, '3 séries de 8 a 12 · descanso de 1 min 30 s'],
  ])('%#', (prescription, item, text) => expect(describePrescription(prescription, item)).toBe(text));

  it('RPE com vírgula e com o valor atual na lista', () => {
    expect(formatRpe(8.5)).toBe('8,5');
    expect(rpeOptions(8)).toHaveLength(11);
    expect(rpeOptions(3)[0]).toBe(3);
  });
});
