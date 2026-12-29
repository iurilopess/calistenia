import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import type { Workout } from '../../domain/schemas/workout.ts';
import { MAX_ITEMS, Workout as WorkoutSchema } from '../../domain/schemas/workout.ts';
import { addItem, moveItem, nextInstant, suggestName } from '../../domain/workouts/workout.ts';
import { useAccount } from '../account/account.ts';
import { Suggestions } from '../history/Suggestions.tsx';
import { useLibrary } from '../library/library.ts';
import { SaveStatus } from '../library/SaveStatus.tsx';
import { LibraryGate } from '../library/LibraryGate.tsx';
import { StartWorkout } from '../session/StartWorkout.tsx';
import { ExercisePicker } from './ExercisePicker.tsx';
import { ItemEditor } from './ItemEditor.tsx';

const DEFAULT_REST = 90;

export function WorkoutPage() {
  const { id = '' } = useParams();
  const { status } = useLibrary();
  if (status === 'ready') return <WorkoutEditor key={id} id={id} />;
  return (
    <main>
      <title>Treino · Calistenia</title>
      <header className="hero">
        <BackToWorkouts />
        <h1>Treino</h1>
      </header>
      <LibraryGate purpose="montar treinos">{null}</LibraryGate>
    </main>
  );
}

const BackToWorkouts = () => (
  <nav aria-label="Navegação">
    <Link to="/treinos" className="back">
      Treinos
    </Link>
  </nav>
);

/** Cada mudança é gravada na hora. Não há botão de salvar. */
function WorkoutEditor({ id }: { id: string }) {
  const library = useLibrary();
  const account = useAccount();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const stored = library.workouts.find((workout) => workout.id === id);
  const isNew = (location.state as { isNew?: boolean } | null)?.isNew === true;
  const [draft, setDraft] = useState<Workout | null>(() =>
    stored || !isNew
      ? null
      : { id, name: suggestName(library.workouts.map((w) => w.name)), items: [], updatedAt: nextInstant(undefined, Date.now()) },
  );
  const [nameText, setNameText] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Vale a edição mais recente: a desta tela ou a que chegou de outro aparelho.
  const workout = stored && (!draft || stored.updatedAt > draft.updatedAt) ? stored : draft;

  if (!workout) {
    return (
      <main>
        <title>Treino não encontrado · Calistenia</title>
        <header className="hero">
          <BackToWorkouts />
          <h1>Treino não encontrado</h1>
        </header>
        <p className="empty">Ele pode ter sido excluído ou ainda não ter chegado a este aparelho.</p>
      </main>
    );
  }

  const change = (patch: Partial<Workout>) => {
    const next = { ...workout, ...patch, updatedAt: nextInstant(workout.updatedAt, Date.now()) };
    setDraft(next);
    // Um treino novo só é gravado quando recebe o primeiro exercício.
    if (WorkoutSchema.safeParse(next).success) library.saveWorkout(next);
  };

  const profile = account.status === 'signed-in' && account.profile.status === 'ready' ? account.profile.profile : null;

  if (params.has('adicionar')) {
    // Quem abriu este endereço direto não tem para onde voltar dentro do app.
    const close = () =>
      location.key === 'default' ? setParams({}, { replace: true, state: location.state }) : void navigate(-1);
    return (
      <ExercisePicker
        workoutName={workout.name}
        added={new Set(workout.items.map((item) => item.exerciseId))}
        full={workout.items.length >= MAX_ITEMS}
        equipment={profile?.equipment ?? []}
        onAdd={(exercise) => change({ items: addItem(workout.items, exercise, profile?.defaultRestSeconds ?? DEFAULT_REST) })}
        onClose={close}
      />
    );
  }

  const empty = workout.items.length === 0;
  return (
    <main>
      <title>{`${workout.name} · Calistenia`}</title>
      <header className="hero">
        <BackToWorkouts />
        <h1>{workout.name}</h1>
      </header>
      {library.saveFailed && (
        <p className="empty error" role="alert">
          A última alteração não foi salva. Tente de novo.
        </p>
      )}
      {stored && (
        <section aria-label="Treinar">
          <StartWorkout workout={workout} />
        </section>
      )}
      {stored && <Suggestions workout={workout} onChange={(items) => change({ items })} />}
      <section aria-label="Montagem do treino">
        <div className="form">
          <label>
            Nome do treino
            <input
              id="workout-name"
              maxLength={80}
              autoComplete="off"
              value={nameText ?? workout.name}
              onChange={(event) => {
                setNameText(event.target.value);
                const name = event.target.value.trim();
                if (name) change({ name });
              }}
              onBlur={() => setNameText(null)}
            />
          </label>
        </div>
        {!empty && (
          <ol className="items">
            {workout.items.map((item, index) => (
              <ItemEditor
                key={item.exerciseId}
                item={item}
                exercise={library.catalog.get(item.exerciseId)}
                first={index === 0}
                last={index === workout.items.length - 1}
                onChange={(prescription) =>
                  change({ items: workout.items.map((other) => (other === item ? { ...item, prescription } : other)) })
                }
                onMove={(offset) => change({ items: moveItem(workout.items, index, index + offset) })}
                onRemove={() => change({ items: workout.items.filter((other) => other !== item) })}
              />
            ))}
          </ol>
        )}
        <button type="button" className={empty ? 'primary add' : 'secondary'} onClick={() => setParams({ adicionar: '1' }, { state: location.state })}>
          Adicionar exercício
        </button>
        {empty ? <p className="note">O treino é salvo quando você adiciona o primeiro exercício.</p> : <SaveStatus />}
      </section>
      {stored && (
        <section aria-label="Excluir treino">
          {deleting ? (
            <>
              <p role="alert">Excluir {workout.name}? Não dá para desfazer.</p>
              <div className="options">
                <button type="button" className="secondary" onClick={() => setDeleting(false)}>
                  Manter treino
                </button>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    library.removeWorkout(id);
                    void navigate('/treinos', { replace: true });
                  }}
                >
                  Excluir de vez
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="link" onClick={() => setDeleting(true)}>
              Excluir treino
            </button>
          )}
        </section>
      )}
    </main>
  );
}
