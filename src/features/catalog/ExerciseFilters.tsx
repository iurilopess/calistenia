import type { CatalogFilter } from '../../domain/catalog/catalog.ts';
import { Category, Equipment } from '../../domain/schemas/exercise.ts';
import { Chip } from '../../ui/Chip.tsx';
import { categoryLabel, equipmentLabel } from './labels.ts';

interface ExerciseFiltersProps {
  filter: CatalogFilter;
  onChange: (patch: CatalogFilter) => void;
}

export function ExerciseSearch({ filter, onChange }: ExerciseFiltersProps) {
  return (
    <input
      id="search"
      type="search"
      aria-label="Buscar exercício"
      placeholder="Buscar exercício"
      autoComplete="off"
      value={filter.query ?? ''}
      onChange={(event) => onChange({ query: event.target.value })}
    />
  );
}

export function ExerciseFilters({ filter, onChange }: ExerciseFiltersProps) {
  const equipment = filter.equipment ?? [];
  return (
    <div className="filters">
      <div role="group" aria-label="Categoria" className="chips">
        {Category.options.map((category) => (
          <Chip
            key={category}
            group={category}
            pressed={filter.category === category}
            onClick={() => onChange({ category: filter.category === category ? undefined : category })}
          >
            {categoryLabel[category]}
          </Chip>
        ))}
      </div>
      <div role="group" aria-label="Equipamento disponível" className="chips">
        {Equipment.options.map((item) => (
          <Chip
            key={item}
            pressed={equipment.includes(item)}
            onClick={() =>
              onChange({ equipment: equipment.includes(item) ? equipment.filter((other) => other !== item) : [...equipment, item] })
            }
          >
            {equipmentLabel[item]}
          </Chip>
        ))}
      </div>
    </div>
  );
}
