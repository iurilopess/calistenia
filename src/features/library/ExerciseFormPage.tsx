import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Category, Equipment } from '../../domain/schemas/exercise.ts';
import { CustomExercise } from '../../domain/schemas/workout.ts';
import { categoryLabel, equipmentLabel } from '../catalog/labels.ts';
import { LibraryGate } from './LibraryGate.tsx';
import { useLibrary } from './library.ts';

/** Cria um exercício próprio ou edita um existente. */
export function ExerciseFormPage() {
  const { id } = useParams();
  const { own } = useLibrary();
  const current = id === undefined ? undefined : own.get(id);
  const title = id === undefined ? 'Criar exercício' : 'Editar exercício';
  return (
    <main>
      <title>{`${title} · Calistenia`}</title>
      <header className="hero">
        <nav aria-label="Navegação">
          <Link to={current ? `/exercicio/${current.id}` : '/'} className="back">
            {current ? current.name : 'Exercícios'}
          </Link>
        </nav>
        <h1>{title}</h1>
      </header>
      <LibraryGate purpose="criar exercícios">
        {id !== undefined && !current ? (
          <p className="empty">Só é possível editar exercícios criados por você.</p>
        ) : (
          <ExerciseForm key={current?.id ?? 'new'} current={current} />
        )}
      </LibraryGate>
    </main>
  );
}

function ExerciseForm({ current }: { current: CustomExercise | undefined }) {
  const { saveExercise } = useLibrary();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = CustomExercise.safeParse({
      id: current?.id ?? crypto.randomUUID(),
      name: data.get('name'),
      category: data.get('category'),
      equipment: data.getAll('equipment'),
      metric: current?.metric ?? { kind: data.get('kind'), unilateral: data.has('unilateral') },
      prerequisites: [],
      archived: current?.archived ?? false,
    });
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      setError(field === 'equipment' ? 'Escolha pelo menos um lugar para fazer.' : 'Informe um nome de até 80 caracteres.');
      return;
    }
    saveExercise(parsed.data);
    void navigate(`/exercicio/${parsed.data.id}`, { replace: true });
  };

  return (
    <section aria-label="Dados do exercício">
      <form className="form" onSubmit={submit}>
        <label>
          Nome
          <input id="name" name="name" maxLength={80} autoComplete="off" defaultValue={current?.name} required />
        </label>
        <label>
          Categoria
          <select id="category" name="category" defaultValue={current?.category ?? 'push'}>
            {Category.options.map((category) => (
              <option key={category} value={category}>
                {categoryLabel[category]}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Onde fazer</legend>
          {Equipment.options.map((item) => (
            <label key={item} className="check">
              <input
                type="checkbox"
                id={`equipment-${item}`}
                name="equipment"
                value={item}
                defaultChecked={current?.equipment.includes(item) ?? false}
              />
              {equipmentLabel[item]}
            </label>
          ))}
        </fieldset>
        <fieldset disabled={current !== undefined}>
          <legend>Como contar</legend>
          <label className="check">
            <input type="radio" id="kind-reps" name="kind" value="reps" defaultChecked={current?.metric.kind !== 'hold'} />
            Repetições
          </label>
          <label className="check">
            <input type="radio" id="kind-hold" name="kind" value="hold" defaultChecked={current?.metric.kind === 'hold'} />
            Tempo
          </label>
          <label className="check">
            <input type="checkbox" id="unilateral" name="unilateral" defaultChecked={current?.metric.unilateral ?? false} />
            Um lado de cada vez
          </label>
          <p className="hint">
            {current
              ? 'A forma de contar não muda, para não alterar treinos já montados.'
              : 'A forma de contar não pode ser trocada depois.'}
          </p>
        </fieldset>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button type="submit" className="primary">
          Salvar exercício
        </button>
      </form>
    </section>
  );
}
