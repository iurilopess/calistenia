import type { CatalogFilter } from '../../domain/catalog/catalog.ts';
import { Category, Equipment } from '../../domain/schemas/exercise.ts';

/** Os filtros ficam no endereço, para o botão voltar não perdê-los. Valores inválidos são ignorados. */
export function readFilter(params: URLSearchParams): Required<Pick<CatalogFilter, 'equipment' | 'query'>> & CatalogFilter {
  const category = Category.safeParse(params.get('categoria'));
  return {
    category: category.success ? category.data : undefined,
    equipment: Equipment.options.filter((item) => params.getAll('equipamento').includes(item)),
    query: params.get('busca') ?? '',
  };
}

export function writeFilter({ category, equipment = [], query = '' }: CatalogFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (category) params.set('categoria', category);
  for (const item of equipment) params.append('equipamento', item);
  if (query) params.set('busca', query);
  return params;
}
