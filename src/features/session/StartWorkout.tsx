import { Link, useNavigate } from 'react-router';
import type { Workout } from '../../domain/schemas/workout.ts';
import { startSession } from '../../domain/session/session.ts';
import { useLibrary } from '../library/library.ts';
import { useDevice } from './device.ts';

/** Começa o treino, ou leva ao que já está em andamento. */
export function StartWorkout({ workout }: { workout: Workout }) {
  const { catalog, sessions, sessionsFailed, saveSession } = useLibrary();
  const device = useDevice();
  const navigate = useNavigate();
  if (sessionsFailed) return <p className="note" role="alert">Não foi possível carregar seus treinos em andamento. Feche e abra o app para tentar de novo.</p>;
  const active = sessions?.[0];
  if (active) {
    return (
      <Link to={`/sessao/${active.id}`} className="primary wide">
        Continuar {active.workoutName}
      </Link>
    );
  }
  const start = () => {
    const session = startSession(workout, catalog, crypto.randomUUID(), Date.now());
    if (!session) return;
    device.prepareSound();
    saveSession(session);
    void navigate(`/sessao/${session.id}`);
  };
  return (
    <button type="button" className="primary wide" disabled={!sessions || !workout.items.some((item) => catalog.get(item.exerciseId))} onClick={start}>
      Iniciar treino
    </button>
  );
}
