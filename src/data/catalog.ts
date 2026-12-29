import { createCatalog } from '../domain/catalog/catalog.ts';
import type { Category, Equipment, Exercise, Metric } from '../domain/schemas/exercise.ts';

const reps: Metric = { kind: 'reps', unilateral: false };
const repsEachSide: Metric = { kind: 'reps', unilateral: true };
const hold: Metric = { kind: 'hold', unilateral: false };
const holdEachSide: Metric = { kind: 'hold', unilateral: true };

type Requirement = [exerciseId: string, sets: number, value: number];

const exercise = (
  category: Category,
  id: string,
  name: string,
  equipment: Equipment[],
  metric: Metric,
  ...requirements: Requirement[]
): Exercise => ({
  id,
  name,
  category,
  equipment,
  metric,
  prerequisites: requirements.map(([exerciseId, sets, value]) => ({ exerciseId, sets, value })),
});

/** "bar" cobre barra fixa e paralelas. */
export const builtInExercises: Exercise[] = [
  // Empurrar
  exercise('push', 'wall-push-up', 'Flexão na parede', ['floor'], reps),
  exercise('push', 'knee-push-up', 'Flexão com joelhos apoiados', ['floor'], reps, ['wall-push-up', 3, 15]),
  exercise('push', 'push-up', 'Flexão', ['floor'], reps, ['knee-push-up', 3, 12]),
  exercise('push', 'diamond-push-up', 'Flexão diamante', ['floor'], reps, ['push-up', 3, 12]),
  exercise('push', 'archer-push-up', 'Flexão arqueiro', ['floor'], repsEachSide, ['diamond-push-up', 3, 12]),
  exercise('push', 'pike-push-up', 'Flexão pike', ['floor'], reps, ['push-up', 3, 12]),
  exercise('push', 'elevated-pike-push-up', 'Flexão pike com pés elevados', ['floor'], reps, ['pike-push-up', 3, 10]),
  exercise('push', 'ring-push-up', 'Flexão nas argolas', ['rings'], reps, ['push-up', 3, 12]),
  exercise('push', 'negative-dip', 'Mergulho negativo nas paralelas', ['bar'], reps, ['push-up', 3, 10]),
  exercise('push', 'bar-dip', 'Mergulho nas paralelas', ['bar'], reps, ['negative-dip', 3, 6]),
  exercise('push', 'ring-dip', 'Mergulho nas argolas', ['rings'], reps, ['bar-dip', 3, 10], ['ring-support', 3, 30]),

  // Puxar
  exercise('pull', 'dead-hang', 'Suspensão passiva', ['bar', 'rings'], hold),
  exercise('pull', 'scapular-pull-up', 'Puxada escapular', ['bar', 'rings'], reps, ['dead-hang', 3, 30]),
  exercise('pull', 'inverted-row', 'Remada invertida', ['bar', 'rings'], reps),
  exercise('pull', 'elevated-row', 'Remada invertida com pés elevados', ['bar', 'rings'], reps, ['inverted-row', 3, 12]),
  exercise('pull', 'negative-pull-up', 'Barra negativa', ['bar', 'rings'], reps, ['scapular-pull-up', 3, 10], ['inverted-row', 3, 10]),
  exercise('pull', 'chin-up', 'Barra supinada', ['bar', 'rings'], reps, ['negative-pull-up', 3, 5]),
  exercise('pull', 'pull-up', 'Barra pronada', ['bar', 'rings'], reps, ['chin-up', 3, 6]),
  exercise('pull', 'chest-to-bar', 'Barra com peito na barra', ['bar'], reps, ['pull-up', 3, 10]),
  exercise('pull', 'archer-pull-up', 'Barra arqueiro', ['bar', 'rings'], repsEachSide, ['pull-up', 3, 12]),

  // Pernas
  exercise('legs', 'squat', 'Agachamento', ['floor'], reps),
  exercise('legs', 'wall-sit', 'Cadeirinha na parede', ['floor'], hold),
  exercise('legs', 'glute-bridge', 'Elevação de quadril', ['floor'], reps),
  exercise('legs', 'single-leg-glute-bridge', 'Elevação de quadril com uma perna', ['floor'], repsEachSide, ['glute-bridge', 3, 15]),
  exercise('legs', 'reverse-lunge', 'Avanço para trás', ['floor'], repsEachSide, ['squat', 3, 15]),
  exercise('legs', 'bulgarian-split-squat', 'Agachamento búlgaro', ['floor'], repsEachSide, ['reverse-lunge', 3, 12]),
  exercise('legs', 'cossack-squat', 'Agachamento cossaco', ['floor'], repsEachSide, ['squat', 3, 20]),
  exercise('legs', 'pistol-squat', 'Agachamento pistol', ['floor'], repsEachSide, ['bulgarian-split-squat', 3, 12], ['cossack-squat', 3, 8]),
  exercise('legs', 'single-leg-calf-raise', 'Panturrilha com uma perna', ['floor'], repsEachSide),

  // Core
  exercise('core', 'plank', 'Prancha', ['floor'], hold),
  exercise('core', 'side-plank', 'Prancha lateral', ['floor'], holdEachSide, ['plank', 3, 30]),
  exercise('core', 'dead-bug', 'Inseto morto', ['floor'], repsEachSide),
  exercise('core', 'hollow-hold', 'Canoinha', ['floor'], hold, ['dead-bug', 3, 10]),
  exercise('core', 'hanging-knee-raise', 'Elevação de joelhos na barra', ['bar', 'rings'], reps, ['dead-hang', 3, 30]),
  exercise('core', 'hanging-leg-raise', 'Elevação de pernas na barra', ['bar', 'rings'], reps, ['hanging-knee-raise', 3, 12], ['hollow-hold', 3, 30]),
  exercise('core', 'toes-to-bar', 'Pés na barra', ['bar'], reps, ['hanging-leg-raise', 3, 10]),

  // Skills e estáticos
  exercise('skill', 'ring-support', 'Apoio nas argolas', ['rings'], hold, ['push-up', 3, 10]),
  exercise('skill', 'crow-pose', 'Postura do corvo', ['floor'], hold, ['plank', 3, 45]),
  exercise('skill', 'wall-handstand', 'Parada de mãos na parede', ['floor'], hold, ['pike-push-up', 3, 8], ['hollow-hold', 3, 30]),
  exercise('skill', 'handstand', 'Parada de mãos livre', ['floor'], hold, ['wall-handstand', 3, 45]),
  exercise('skill', 'tuck-l-sit', 'L-sit grupado', ['floor', 'bar', 'rings'], hold, ['hollow-hold', 3, 30]),
  exercise('skill', 'l-sit', 'L-sit', ['floor', 'bar', 'rings'], hold, ['tuck-l-sit', 3, 20]),
  exercise('skill', 'tuck-planche', 'Planche grupada', ['floor', 'bar'], hold, ['crow-pose', 3, 30], ['bar-dip', 3, 10]),
  exercise('skill', 'tuck-front-lever', 'Front lever grupado', ['bar', 'rings'], hold, ['pull-up', 3, 8], ['hollow-hold', 3, 45]),
  exercise('skill', 'advanced-tuck-front-lever', 'Front lever grupado avançado', ['bar', 'rings'], hold, ['tuck-front-lever', 3, 20]),
  exercise('skill', 'bar-muscle-up', 'Muscle-up na barra', ['bar'], reps, ['chest-to-bar', 3, 5], ['bar-dip', 3, 12]),
  exercise('skill', 'ring-muscle-up', 'Muscle-up nas argolas', ['rings'], reps, ['chest-to-bar', 3, 5], ['ring-dip', 3, 8]),
];

export const catalog = createCatalog(builtInExercises);
