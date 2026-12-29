import { Link, useSearchParams } from 'react-router';
import { filterExercises, type Catalog, type CatalogFilter } from '../../domain/catalog/catalog.ts';
import { Category, type Exercise } from '../../domain/schemas/exercise.ts';
import { MainNav } from '../account/MainNav.tsx';
import { Thumb } from '../demos/Thumb.tsx';
import { useLibrary } from '../library/library.ts';
import { ExerciseFilters, ExerciseSearch } from './ExerciseFilters.tsx';
import { readFilter, writeFilter } from './filter-params.ts';
import { categoryLabel, describeEquipment, describeMetric } from './labels.ts';

export function CatalogPage() {
  const { catalog, own, status } = useLibrary();
  const [params, setParams] = useSearchParams();
  const filter = readFilter(params);
  const change = (patch: CatalogFilter) => setParams(writeFilter({ ...filter, ...patch }), { replace: true });

  const matches = filterExercises(catalog.exercises, filter);
  const found = matches.filter((exercise) => !own.get(exercise.id)?.archived);
  const archived = matches.filter((exercise) => own.get(exercise.id)?.archived);
  const active = params.size > 0;

  return (
    <main>
      <title>Exercícios · Calistenia</title>
      <header className="hero">
        <MainNav />
        <h1>Exercícios</h1>
        <ExerciseSearch filter={filter} onChange={change} />
      </header>

      <ExerciseFilters filter={filter} onChange={change} />

      <div className="count">
        <p role="status">{found.length === 1 ? '1 exercício' : `${found.length} exercícios`}</p>
        {active && (
          <button type="button" className="link" onClick={() => setParams({}, { replace: true })}>
            Limpar filtros
          </button>
        )}
        {status === 'ready' && !active && (
          <Link to="/exercicio/novo" className="link">
            Criar exercício
          </Link>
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
                  <Row key={exercise.id} exercise={exercise} catalog={catalog} own={own.has(exercise.id)} />
                ))}
              </ul>
            </section>
          )
        );
      })}

      {archived.length > 0 && (
        <section aria-labelledby="archived">
          <h2 id="archived">Arquivados</h2>
          <ul className="rows">
            {archived.map((exercise) => (
              <Row key={exercise.id} exercise={exercise} catalog={catalog} own />
            ))}
          </ul>
        </section>
      )}

      <p className="empty">
        <Link to="/creditos">Créditos das ilustrações</Link>
      </p>
    </main>
  );
}

function Row({ exercise, catalog, own }: { exercise: Exercise; catalog: Catalog; own: boolean }) {
  const required = exercise.prerequisites.map((p) => catalog.get(p.exerciseId)?.name).join(' e ');
  return (
    <li>
      <Link to={`/exercicio/${exercise.id}`} className="with-thumb">
        <Thumb {...exercise} />
        <strong>{exercise.name}</strong>
        <span>
          {describeMetric(exercise)} · {describeEquipment(exercise.equipment)}
        </span>
        <span>{own ? 'Criado por você' : required ? `Depois de ${required}` : 'Ponto de partida'}</span>
      </Link>
    </li>
  );
}
