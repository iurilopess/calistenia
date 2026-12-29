import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Category, type Exercise } from '../../domain/schemas/exercise.ts';
import { categoryLabel } from './labels.ts';

interface ExerciseGroupsProps {
  exercises: readonly Exercise[];
  /** Com filtro ativo tudo aparece em grade. Sem filtro, cada grupo passa para o lado. */
  filtered: boolean;
  onShowAll: (category: Category) => void;
  children: (exercise: Exercise) => ReactNode;
}

/** Uma faixa de cor por grupo, com os exercícios em cartões. */
export function ExerciseGroups({ exercises, filtered, onShowAll, children }: ExerciseGroupsProps) {
  return Category.options.map((category) => {
    const group = exercises.filter((exercise) => exercise.category === category);
    if (group.length === 0) return null;
    return (
      <section key={category} className="band" data-group={category} aria-labelledby={`group-${category}`}>
        <div className="band-head">
          <h2 id={`group-${category}`}>{categoryLabel[category]}</h2>
          {!filtered && group.length > 2 && (
            <button type="button" className="link" aria-label={`Ver os ${group.length} de ${categoryLabel[category]}`} onClick={() => onShowAll(category)}>
              Ver os {group.length}
            </button>
          )}
        </div>
        {filtered ? <ul className="cards">{group.map(children)}</ul> : <Row category={category}>{group.map(children)}</Row>}
      </section>
    );
  });
}

/** Guarda até onde cada faixa foi passada, para a volta de um exercício não recomeçar do início. */
const positions = new Map<Category, number>();

function Row({ category, children }: { category: Category; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollLeft = positions.get(category) ?? 0;
  }, [category]);
  return (
    <ul ref={list} className="cards sideways" onScroll={(event) => positions.set(category, event.currentTarget.scrollLeft)}>
      {children}
    </ul>
  );
}
