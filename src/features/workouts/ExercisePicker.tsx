import { useEffect, useState } from 'react';
import { filterExercises, type CatalogFilter } from '../../domain/catalog/catalog.ts';
import type { Equipment, Exercise } from '../../domain/schemas/exercise.ts';
import { MAX_ITEMS } from '../../domain/schemas/workout.ts';
import { ExerciseGroups } from '../catalog/ExerciseGroups.tsx';
import { ExerciseFilters, ExerciseSearch } from '../catalog/ExerciseFilters.tsx';
import { describeMetric } from '../catalog/labels.ts';
import { Thumb } from '../demos/Thumb.tsx';
import { useLibrary } from '../library/library.ts';

interface ExercisePickerProps {
  workoutName: string;
  added: ReadonlySet<string>;
  full: boolean;
  /** Onde a pessoa treina, conforme o perfil. */
  equipment: readonly Equipment[];
  onAdd: (exercise: Exercise) => void;
  onClose: () => void;
}

export function ExercisePicker({ workoutName, added, full, equipment, onAdd, onClose }: ExercisePickerProps) {
  const { catalog, own } = useLibrary();
  const [filter, setFilter] = useState<CatalogFilter>({ equipment });
  const change = (patch: CatalogFilter) => setFilter((current) => ({ ...current, ...patch }));
  const found = filterExercises(catalog.exercises, filter).filter((exercise) => !own.get(exercise.id)?.archived);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main>
      <title>Adicionar exercício · Calistenia</title>
      <header className="hero">
        <nav aria-label="Navegação">
          <button type="button" className="back" onClick={onClose}>
            {workoutName}
          </button>
        </nav>
        <h1>Adicionar exercício</h1>
        <ExerciseSearch filter={filter} onChange={change} />
      </header>
      <ExerciseFilters filter={filter} onChange={change} />
      <section aria-label="Avisos" className="alerts">
        {full && <p className="note" role="status">O treino chegou ao limite de {MAX_ITEMS} exercícios.</p>}
        {found.length === 0 && <p className="note">Nenhum exercício combina com esses filtros.</p>}
      </section>
      <ExerciseGroups
        exercises={found}
        filtered={filter.category !== undefined || Boolean(filter.query)}
        onShowAll={(category) => {
          change({ category });
          window.scrollTo(0, 0);
        }}
      >
        {(exercise) => {
          const included = added.has(exercise.id);
          return (
            <li key={exercise.id}>
              <button type="button" className="card" disabled={included || full} onClick={() => onAdd(exercise)}>
                <Thumb {...exercise} />
                <strong>{exercise.name}</strong>
                <span>{describeMetric(exercise)}</span>
                <em>{included ? 'No treino' : full ? '' : 'Adicionar'}</em>
              </button>
            </li>
          );
        }}
      </ExerciseGroups>
      <div className="dock">
        <button type="button" className="primary" onClick={onClose}>
          Concluir
        </button>
        <p role="status">{added.size === 1 ? '1 exercício no treino' : `${added.size} exercícios no treino`}</p>
      </div>
    </main>
  );
}
