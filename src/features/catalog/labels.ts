import type { Category, Equipment, Exercise, Prerequisite } from '../../domain/schemas/exercise.ts';

export const categoryLabel: Record<Category, string> = {
  push: 'Empurrar',
  pull: 'Puxar',
  legs: 'Pernas',
  core: 'Core',
  skill: 'Skills e estáticos',
};

export const equipmentLabel: Record<Equipment, string> = {
  floor: 'Chão',
  bar: 'Barras',
  rings: 'Argolas',
};

const joinOr = new Intl.ListFormat('pt-BR', { type: 'disjunction' });

export const describeEquipment = (equipment: readonly Equipment[]) =>
  joinOr.format(equipment.map((item, i) => (i === 0 ? equipmentLabel[item] : equipmentLabel[item].toLowerCase())));

export const describeMetric = ({ metric }: Exercise) =>
  (metric.kind === 'reps' ? 'Repetições' : 'Tempo') + (metric.unilateral ? ' por lado' : '');

/** Ex.: "3 séries de 12 repetições por lado". */
export function describeGoal({ sets, value }: Prerequisite, { metric }: Exercise) {
  const one = value === 1;
  const unit = metric.kind === 'reps' ? (one ? 'repetição' : 'repetições') : one ? 'segundo' : 'segundos';
  return `${sets} ${sets === 1 ? 'série' : 'séries'} de ${value} ${unit}${metric.unilateral ? ' por lado' : ''}`;
}
