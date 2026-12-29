import { describe, expect, it } from 'vitest';
import { Category, Equipment } from '../domain/schemas/exercise.ts';
import { builtInExercises, catalog } from './catalog.ts';

describe('catálogo embutido', () => {
  it('é válido e não perde exercícios', () => {
    expect(catalog.exercises).toHaveLength(builtInExercises.length);
    expect(catalog.exercises.length).toBeGreaterThanOrEqual(40);
  });

  it('não repete nomes', () => {
    expect(new Set(catalog.exercises.map((e) => e.name)).size).toBe(catalog.exercises.length);
  });

  it.each(Category.options)('tem ponto de partida e progressão em %s', (category) => {
    const list = catalog.exercises.filter((e) => e.category === category);
    expect(list.length).toBeGreaterThanOrEqual(5);
    expect(list.some((e) => e.prerequisites.length > 0)).toBe(true);
  });

  it.each(Equipment.options)('tem exercícios com %s', (equipment) => {
    expect(catalog.exercises.some((e) => e.equipment.includes(equipment))).toBe(true);
  });

  it('cobre todos os tipos de métrica', () => {
    const kinds = new Set(catalog.exercises.map((e) => `${e.metric.kind}-${e.metric.unilateral}`));
    expect(kinds.size).toBe(4);
  });
});
