import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../domain/schemas/exercise.ts';
import { readFilter, writeFilter } from './filter-params.ts';
import { describeEquipment, describeGoal } from './labels.ts';

const withMetric = (kind: 'reps' | 'hold', unilateral: boolean): Exercise => ({
  id: 'abc', name: 'abc', category: 'core', equipment: ['floor'], metric: { kind, unilateral }, prerequisites: [],
});

describe('textos', () => {
  it.each([
    [3, 12, withMetric('reps', false), '3 séries de 12 repetições'],
    [3, 8, withMetric('reps', true), '3 séries de 8 repetições por lado'],
    [2, 30, withMetric('hold', true), '2 séries de 30 segundos por lado'],
    [1, 1, withMetric('hold', false), '1 série de 1 segundo'],
  ])('descreve %i x %i', (sets, value, exercise, text) => {
    expect(describeGoal({ exerciseId: 'abc', sets, value }, exercise)).toBe(text);
  });
  it('lista equipamentos alternativos', () => {
    expect(describeEquipment(['floor', 'bar', 'rings'])).toBe('Chão, barras ou argolas');
  });
});

describe('filtros no endereço', () => {
  it('voltam iguais', () => {
    const filter = { category: 'pull' as const, equipment: ['bar' as const, 'rings' as const], query: 'barra' };
    expect(readFilter(writeFilter(filter))).toEqual(filter);
  });
  it('ignora valores desconhecidos', () => {
    expect(readFilter(new URLSearchParams('categoria=x&equipamento=y'))).toEqual({ category: undefined, equipment: [], query: '' });
  });
});
