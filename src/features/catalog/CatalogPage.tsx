import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { filterExercises, type Catalog, type CatalogFilter } from '../../domain/catalog/catalog.ts';
import { Category, Equipment, type Exercise } from '../../domain/schemas/exercise.ts';
import { Chip } from '../../ui/Chip.tsx';
import { readFilter, writeFilter } from './filter-params.ts';
import { categoryLabel, describeEquipment, describeMetric, equipmentLabel } from './labels.ts';

interface CatalogPageProps {
  catalog: Catalog;
  /** Acesso à conta, no topo da tela. */
  account?: ReactNode;
}

export function CatalogPage({ catalog, account }: CatalogPageProps) {
  const [params, setParams] = useSearchParams();
  const filter = readFilter(params);
  const change = (patch: CatalogFilter) => setParams(writeFilter({ ...filter, ...patch }), { replace: true });
  const toggle = (item: Equipment) =>
    change({
      equipment: filter.equipment.includes(item)
        ? filter.equipment.filter((other) => other !== item)
        : [...filter.equipment, item],
    });

  const found = filterExercises(catalog.exercises, filter);
  const active = params.size > 0;

  return (
    <main>
      <title>Exercícios · Calistenia</title>
      <header className="hero">
        <div className="title">
          <h1>Exercícios</h1>
          {account}
        </div>
        <input
          id="search"
          type="search"
          aria-label="Buscar exercício"
          placeholder="Buscar exercício"
          autoComplete="off"
          value={filter.query}
          onChange={(event) => change({ query: event.target.value })}
        />
      </header>

      <div className="filters">
        <div role="group" aria-label="Categoria" className="chips">
          {Category.options.map((category) => (
            <Chip
              key={category}
              pressed={filter.category === category}
              onClick={() => change({ category: filter.category === category ? undefined : category })}
            >
              {categoryLabel[category]}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Equipamento disponível" className="chips">
          {Equipment.options.map((item) => (
            <Chip key={item} pressed={filter.equipment.includes(item)} onClick={() => toggle(item)}>
              {equipmentLabel[item]}
            </Chip>
          ))}
        </div>
      </div>

      <div className="count">
        <p role="status">{found.length === 1 ? '1 exercício' : `${found.length} exercícios`}</p>
        {active && (
          <button type="button" className="link" onClick={() => setParams({}, { replace: true })}>
            Limpar filtros
          </button>
        )}
      </div>

      {found.length === 0 && <p className="empty">Nenhum exercício combina com esses filtros.</p>}

      {Category.options.map((category) => {
        const group = found.filter((exercise) => exercise.category === category);
        return (
          group.length > 0 && (
            <section key={category} aria-labelledby={`group-${category}`}>
              <h2 id={`group-${category}`}>{categoryLabel[category]}</h2>
              <ul className="rows">
                {group.map((exercise) => (
                  <Row key={exercise.id} exercise={exercise} catalog={catalog} />
                ))}
              </ul>
            </section>
          )
        );
      })}
    </main>
  );
}

function Row({ exercise, catalog }: { exercise: Exercise; catalog: Catalog }) {
  const required = exercise.prerequisites.map((p) => catalog.get(p.exerciseId)?.name).join(' e ');
  return (
    <li>
      <Link to={`/exercicio/${exercise.id}`}>
        <strong>{exercise.name}</strong>
        <span>
          {describeMetric(exercise)} · {describeEquipment(exercise.equipment)}
        </span>
        <span>{required ? `Depois de ${required}` : 'Ponto de partida'}</span>
      </Link>
    </li>
  );
}
