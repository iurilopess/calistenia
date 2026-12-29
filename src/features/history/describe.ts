import type { Catalog } from '../../domain/catalog/catalog.ts';
import { progression } from '../../domain/progression/config.ts';
import type { Suggestion } from '../../domain/progression/progression.ts';
import type { Exercise } from '../../domain/schemas/exercise.ts';
import { describeGoal } from '../catalog/labels.ts';
import { unitName } from '../session/describe.ts';

const day = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const month = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
export const describeDay = (instant: string) => capitalize(day.format(new Date(instant)));
export const describeMonth = (instant: string) => capitalize(month.format(new Date(instant)));

const goal = (value: number, { metric }: Exercise) => {
  const unit = value === 1 ? (metric.kind === 'hold' ? 'segundo' : 'repetição') : unitName(metric);
  return `${value} ${unit}${metric.unilateral ? ' por lado' : ''}`;
};

/** O que o app propõe e por quê. */
export function describeSuggestion(suggestion: Suggestion, exercise: Exercise, catalog: Catalog): { title: string; reason: string } {
  switch (suggestion.kind) {
    case 'start':
      return { title: `Comece com ${goal(suggestion.next.target, exercise)}`, reason: 'Você ainda não concluiu este exercício com esta faixa.' };
    case 'increase':
      return { title: `Suba para ${goal(suggestion.next.target, exercise)}`, reason: 'Você cumpriu a meta em todas as séries, com boa forma e dentro do esforço.' };
    case 'reset':
      return {
        title: `Volte para ${goal(suggestion.next.target, exercise)}`,
        reason: 'Nas duas últimas vezes, alguma série ficou abaixo do mínimo ou a forma quebrou em metade delas ou mais.',
      };
    case 'regress':
      return {
        title: 'Volte para uma variação mais fácil',
        reason: 'A meta já está no mínimo, e as duas últimas vezes foram difíceis: séries abaixo do mínimo ou forma quebrada.',
      };
    case 'advance':
      return { title: 'Você pode passar para uma variação mais difícil', reason: 'Por duas vezes seguidas, você fez o máximo da faixa em todas as séries, com boa forma e dentro do esforço.' };
    case 'repeat': {
      const title = `Repita ${goal(suggestion.next.target, exercise)}`;
      switch (suggestion.reason) {
        case 'stale':
          return { title, reason: `Faz mais de ${progression.staleDays} dias desde a última vez. Retome com a última meta.` };
        case 'adjusted':
          return { title: `Próxima meta: ${goal(suggestion.next.target, exercise)}`, reason: 'A meta já foi ajustada depois da última vez.' };
        case 'missing-sets':
          return { title, reason: 'Faltaram séries. Complete todas antes de subir.' };
        case 'below-target':
          return { title, reason: 'Alguma série ficou abaixo da meta.' };
        case 'form':
          return { title, reason: 'A forma quebrou em alguma série. Firme a técnica antes de subir.' };
        case 'too-hard':
          return { title, reason: 'Você cumpriu a meta, mas com esforço acima do alvo.' };
        case 'at-min':
          return { title, reason: 'As duas últimas vezes foram difíceis, mas a meta já está no mínimo e não há variação mais fácil disponível.' };
        case 'once-at-max':
          return { title, reason: 'Você chegou ao topo da faixa. Repita mais uma vez, dentro do esforço, para confirmar.' };
        case 'needs-rpe':
          return { title, reason: 'Você está no topo da faixa. Informe o esforço (RPE) das séries para o app sugerir a próxima variação.' };
        case 'at-max': {
          const { missing } = suggestion;
          const variation = missing && catalog.get(missing.variationId);
          const required = missing && catalog.get(missing.prerequisite.exerciseId);
          return {
            title,
            reason:
              variation && required
                ? `Você está no topo da faixa. Para chegar a ${variation.name}, falta fazer ${describeGoal(missing.prerequisite, required)} de ${required.name} no mesmo treino.`
                : 'Você está no topo da faixa, e não há próxima variação disponível.',
          };
        }
      }
    }
  }
}
