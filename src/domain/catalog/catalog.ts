import { z } from 'zod';
import { Exercise, type Category, type Equipment } from '../schemas/exercise.ts';

/** Exercícios validados, na ordem de progressão, com consultas por id. */
export interface Catalog {
  readonly exercises: readonly Exercise[];
  get(id: string): Exercise | undefined;
  /** Variações que exigem este exercício. */
  next(id: string): readonly Exercise[];
}

export class CatalogError extends Error {
  override name = 'CatalogError';
}

/** Valida os dados e as relações entre exercícios. Lança CatalogError se algo estiver errado. */
export function createCatalog(input: unknown): Catalog {
  const parsed = z.array(Exercise).safeParse(input);
  if (!parsed.success) throw new CatalogError(z.prettifyError(parsed.error));

  const byId = new Map<string, Exercise>();
  for (const exercise of parsed.data) {
    if (byId.has(exercise.id)) throw new CatalogError(`Exercício repetido: ${exercise.id}`);
    byId.set(exercise.id, exercise);
  }

  const depths = measureDepths(byId);
  const depth = (e: Exercise) => depths.get(e.id) ?? 0;
  const exercises = [...byId.values()].sort((a, b) => depth(a) - depth(b));

  return {
    exercises,
    get: (id) => byId.get(id),
    next: (id) => exercises.filter((e) => e.prerequisites.some((p) => p.exerciseId === id)),
  };
}

/** Acrescenta os exercícios da pessoa ao fim do catálogo. Um id do catálogo nunca é substituído. */
export function extendCatalog(base: Catalog, custom: readonly Exercise[]): Catalog {
  const own = custom.filter((e) => !base.get(e.id)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const byId = new Map(own.map((e) => [e.id, e]));
  return { exercises: [...base.exercises, ...own], get: (id) => base.get(id) ?? byId.get(id), next: base.next };
}

/** Tamanho da maior cadeia de pré-requisitos até cada exercício. */
function measureDepths(byId: ReadonlyMap<string, Exercise>): ReadonlyMap<string, number> {
  const depths = new Map<string, number>();
  const path: string[] = [];

  const visit = (exercise: Exercise): number => {
    const known = depths.get(exercise.id);
    if (known !== undefined) return known;
    if (path.includes(exercise.id)) {
      throw new CatalogError(`Ciclo de pré-requisitos: ${[...path, exercise.id].join(' > ')}`);
    }
    path.push(exercise.id);
    let depth = 0;
    const seen = new Set<string>();
    for (const { exerciseId } of exercise.prerequisites) {
      const required = byId.get(exerciseId);
      if (!required) {
        throw new CatalogError(`${exercise.id} exige um exercício inexistente: ${exerciseId}`);
      }
      if (seen.has(exerciseId)) {
        throw new CatalogError(`${exercise.id} repete o pré-requisito ${exerciseId}`);
      }
      seen.add(exerciseId);
      depth = Math.max(depth, visit(required) + 1);
    }
    path.pop();
    depths.set(exercise.id, depth);
    return depth;
  };

  for (const exercise of byId.values()) visit(exercise);
  return depths;
}

export interface CatalogFilter {
  category?: Category | undefined;
  /** Equipamentos disponíveis. Vazio significa qualquer um. */
  equipment?: readonly Equipment[];
  query?: string;
}

export function filterExercises(
  exercises: readonly Exercise[],
  { category, equipment = [], query = '' }: CatalogFilter,
): Exercise[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return exercises.filter((e) => {
    const name = normalize(e.name);
    return (
      (!category || e.category === category) &&
      (equipment.length === 0 || e.equipment.some((item) => equipment.includes(item))) &&
      words.every((word) => name.includes(word))
    );
  });
}

const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
