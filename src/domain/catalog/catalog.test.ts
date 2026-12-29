import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Exercise } from '../schemas/exercise.ts';
import { CatalogError, createCatalog, extendCatalog, filterExercises } from './catalog.ts';

const make = (id: string, requires: string[] = [], extra: Partial<Exercise> = {}): Exercise => ({
  id,
  name: id,
  category: 'push',
  equipment: ['floor'],
  metric: { kind: 'reps', unilateral: false },
  prerequisites: requires.map((exerciseId) => ({ exerciseId, sets: 3, value: 10 })),
  ...extra,
});

describe('createCatalog', () => {
  it('ordena do mais simples ao mais avançado', () => {
    const catalog = createCatalog([make('ccc', ['bbb']), make('bbb', ['aaa']), make('aaa')]);
    expect(catalog.exercises.map((e) => e.id)).toEqual(['aaa', 'bbb', 'ccc']);
  });

  it('usa a cadeia mais longa quando há vários pré-requisitos', () => {
    const catalog = createCatalog([make('ddd', ['aaa', 'ccc']), make('aaa'), make('bbb', ['aaa']), make('ccc', ['bbb'])]);
    expect(catalog.exercises.at(-1)?.id).toBe('ddd');
  });

  it('informa as variações que um exercício libera', () => {
    const catalog = createCatalog([make('aaa'), make('bbb', ['aaa']), make('ccc', ['aaa']), make('ddd', ['bbb'])]);
    expect(catalog.next('aaa').map((e) => e.id)).toEqual(['bbb', 'ccc']);
    expect(catalog.next('ddd')).toEqual([]);
  });

  it.each([
    ['id repetido', [make('aaa'), make('aaa')], /repetido/],
    ['pré-requisito inexistente', [make('aaa', ['zzz'])], /inexistente: zzz/],
    ['pré-requisito duplicado', [make('aaa'), make('bbb', ['aaa', 'aaa'])], /repete/],
    ['exercício que exige a si mesmo', [make('aaa', ['aaa'])], /Ciclo.*aaa > aaa/],
    ['ciclo longo', [make('aaa', ['ccc']), make('bbb', ['aaa']), make('ccc', ['bbb'])], /Ciclo/],
    ['nome vazio', [make('aaa', [], { name: '  ' })], /name/],
    ['sem equipamento', [make('aaa', [], { equipment: [] })], /equipment/],
    ['campo desconhecido', [{ ...make('aaa'), video: 'x' }], /video/],
    ['valor que não é lista', null, /array/],
  ])('recusa %s', (_, input, message) => {
    expect(() => createCatalog(input)).toThrow(CatalogError);
    expect(() => createCatalog(input)).toThrow(message);
  });

  it('sempre lista os pré-requisitos antes, em qualquer ordem de entrada', () => {
    const chain = Array.from({ length: 12 }, (_, i) =>
      make(`ex-${i}`, [i - 1, i - 3].filter((n) => n >= 0).map((n) => `ex-${n}`)),
    );
    fc.assert(
      fc.property(fc.shuffledSubarray(chain, { minLength: chain.length }), (input) => {
        const ids = createCatalog(input).exercises.map((e) => e.id);
        expect(ids).toEqual(chain.map((e) => e.id));
      }),
    );
  });
});

describe('filterExercises', () => {
  const list = [
    make('push-up', [], { name: 'Flexão' }),
    make('ring-dip', [], { name: 'Mergulho nas argolas', equipment: ['rings'] }),
    make('row', [], { name: 'Remada invertida', category: 'pull', equipment: ['bar', 'rings'] }),
  ];
  const ids = (filter: Parameters<typeof filterExercises>[1]) => filterExercises(list, filter).map((e) => e.id);

  it('sem filtro, devolve tudo', () => expect(ids({})).toHaveLength(3));
  it('filtra por categoria', () => expect(ids({ category: 'pull' })).toEqual(['row']));
  it('aceita qualquer um dos equipamentos', () => {
    expect(ids({ equipment: ['rings'] })).toEqual(['ring-dip', 'row']);
    expect(ids({ equipment: ['floor', 'bar'] })).toEqual(['push-up', 'row']);
  });
  it('busca sem acento, sem caixa e fora de ordem', () => {
    expect(ids({ query: 'FLEXAO' })).toEqual(['push-up']);
    expect(ids({ query: ' argolas merg ' })).toEqual(['ring-dip']);
  });
  it('combina os filtros', () => expect(ids({ category: 'push', equipment: ['bar'] })).toEqual([]));
});

describe('exercícios próprios no catálogo', () => {
  const make = (id: string, name: string) => ({
    id, name, category: 'push' as const, equipment: ['floor' as const], metric: { kind: 'reps' as const, unilateral: false }, prerequisites: [],
  });
  it('entram no fim, em ordem alfabética, sem substituir um id do catálogo', () => {
    const extended = extendCatalog(createCatalog([make('base', 'Base')]), [make('zzz', 'Zíper'), make('aaa', 'Ângulo'), make('base', 'Falso')]);
    expect(extended.exercises.map((e) => e.name)).toEqual(['Base', 'Ângulo', 'Zíper']);
    expect(extended.get('base')?.name).toBe('Base');
    expect(extended.get('zzz')?.name).toBe('Zíper');
  });
});
