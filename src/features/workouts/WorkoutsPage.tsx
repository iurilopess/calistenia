import { Link } from 'react-router';
import { MainNav } from '../account/MainNav.tsx';
import { Thumb } from '../demos/Thumb.tsx';
import { useLibrary } from '../library/library.ts';
import { SaveStatus } from '../library/SaveStatus.tsx';
import { LibraryGate } from '../library/LibraryGate.tsx';

export function WorkoutsPage() {
  return (
    <main>
      <title>Treinos · Calistenia</title>
      <header className="hero">
        <MainNav />
        <h1>Treinos</h1>
      </header>
      <LibraryGate purpose="montar treinos">
        <WorkoutList />
      </LibraryGate>
    </main>
  );
}

function WorkoutList() {
  const { workouts, sessions, catalog, confirmed, saveState, unreadable } = useLibrary();
  return (
    <section aria-label="Seus treinos">
      {sessions?.map((session) => (
        <Link key={session.id} to={`/sessao/${session.id}`} className="resume">
          <strong>{session.workoutName}</strong>
          <span>Treino em andamento. Toque para continuar.</span>
        </Link>
      ))}
      {/* O id nasce aqui para que o endereço do treino não mude depois da primeira gravação. */}
      <Link to={`/treinos/${crypto.randomUUID()}`} state={{ isNew: true }} className="primary">
        Montar treino
      </Link>
      {workouts.length === 0 ? (
        <p className="note">
          {confirmed
            ? 'Você ainda não tem treinos.'
            : 'Nenhum treino neste aparelho. Se você já montou algum, conecte-se à internet para carregá-lo.'}
        </p>
      ) : (
        <ul className="blocks">
          {workouts.map((workout) => (
            <li key={workout.id}>
              <Link to={`/treinos/${workout.id}`} className="block">
                <strong>{workout.name}</strong>
                <span>{workout.items.map((item) => catalog.get(item.exerciseId)?.name ?? 'Exercício indisponível').join(', ')}</span>
                <div className="thumbs">
                  {workout.items.slice(0, 4).map(({ exerciseId }) => {
                    const exercise = catalog.get(exerciseId);
                    return <Thumb key={exerciseId} id={exerciseId} name={exercise?.name ?? '?'} category={exercise?.category} />;
                  })}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {saveState !== 'synced' && <SaveStatus />}
      {unreadable > 0 && (
        <p className="note" role="alert">
          Há itens da sua conta que esta versão do app não consegue abrir. Eles continuam guardados. Atualize o app para vê-los.
        </p>
      )}
    </section>
  );
}
