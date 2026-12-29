import { Link } from 'react-router';
import type { CustomExercise } from '../../domain/schemas/workout.ts';
import { useLibrary } from './library.ts';

export function OwnExerciseActions({ exercise }: { exercise: CustomExercise }) {
  const { saveExercise, saveFailed, synced } = useLibrary();
  return (
    <section aria-label="Seu exercício">
      {saveFailed && <p role="alert" className="error">A última alteração não foi salva. Tente de novo.</p>}
      <div className="options">
        <Link to={`/exercicio/${exercise.id}/editar`} className="secondary">
          Editar
        </Link>
        <button type="button" className="link" onClick={() => saveExercise({ ...exercise, archived: !exercise.archived })}>
          {exercise.archived ? 'Restaurar' : 'Arquivar'}
        </button>
      </div>
      <p className="note" role="status">
        {synced ? 'Tudo salvo na sua conta.' : 'Salvo neste aparelho. Será enviado quando houver internet.'}
      </p>
      <p className="hint">
        {exercise.archived
          ? 'Arquivado. Continua nos treinos que já o usam.'
          : 'Arquivar tira o exercício da lista, sem mudar os treinos que já o usam.'}
      </p>
    </section>
  );
}
