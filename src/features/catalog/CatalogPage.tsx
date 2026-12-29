import { Link, useSearchParams } from 'react-router';
import { filterExercises, type CatalogFilter } from '../../domain/catalog/catalog.ts';
import type { Exercise } from '../../domain/schemas/exercise.ts';
import { MainNav } from '../account/MainNav.tsx';
import { Thumb } from '../demos/Thumb.tsx';
import { useLibrary } from '../library/library.ts';
import { ExerciseGroups } from './ExerciseGroups.tsx';
import { ExerciseFilters, ExerciseSearch } from './ExerciseFilters.tsx';
import { readFilter, writeFilter } from './filter-params.ts';
import { describeMetric } from './labels.ts';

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

      <ExerciseGroups
        exercises={found}
        filtered={active}
        onShowAll={(category) => {
          change({ category });
          window.scrollTo(0, 0);
        }}
      >
        {(exercise) => <Card key={exercise.id} exercise={exercise} own={own.has(exercise.id)} />}
      </ExerciseGroups>

      {archived.length > 0 && (
        <section aria-labelledby="archived">
          <h2 id="archived">Arquivados</h2>
          <ul className="cards">
            {archived.map((exercise) => (
              <Card key={exercise.id} exercise={exercise} own />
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

function Card({ exercise, own }: { exercise: Exercise; own: boolean }) {
  return (
    <li>
      <Link to={`/exercicio/${exercise.id}`} className="card">
        <Thumb {...exercise} />
        <strong>{exercise.name}</strong>
        <span>{describeMetric(exercise)}</span>
        {own && <span>Criado por você</span>}
      </Link>
    </li>
  );
}
