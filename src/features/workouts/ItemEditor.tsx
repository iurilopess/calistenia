import { Link } from 'react-router';
import type { Exercise } from '../../domain/schemas/exercise.ts';
import type { Prescription, WorkoutItem } from '../../domain/schemas/workout.ts';
import { adjust, limits, stepValue, valueStep } from '../../domain/workouts/workout.ts';
import { Stepper } from '../../ui/Stepper.tsx';
import { Thumb } from '../demos/Thumb.tsx';
import { describeRest, restOptions } from '../account/profile-options.ts';
import { describePrescription, formatRpe, rpeOptions } from './describe.ts';

interface ItemEditorProps {
  item: WorkoutItem;
  /** Ausente quando o exercício não pôde ser lido neste aparelho. */
  exercise: Exercise | undefined;
  first: boolean;
  last: boolean;
  onChange: (prescription: Prescription) => void;
  onMove: (offset: 1 | -1) => void;
  onRemove: () => void;
}

export function ItemEditor({ item, exercise, first, last, onChange, onMove, onRemove }: ItemEditorProps) {
  const { prescription } = item;
  const set = (patch: Partial<Prescription>) => onChange(adjust(prescription, patch));
  const step = exercise ? valueStep(exercise.metric) : 1;
  const unit = exercise?.metric.kind === 'hold' ? 'segundos' : 'repetições';
  const value = (label: string, key: 'min' | 'max' | 'target', range: { min: number; max: number } = limits.value) => (
    <Stepper label={label} value={prescription[key]} {...range} onStep={(d) => set({ [key]: stepValue(prescription[key], step, d) })} />
  );
  const only = first && last;

  return (
    <li>
      <details>
        <summary className="with-thumb">
          <Thumb id={item.exerciseId} name={exercise?.name ?? '?'} category={exercise?.category} />
          <strong>{exercise?.name ?? 'Exercício indisponível'}</strong>
          <span>{describePrescription(prescription, exercise)}</span>
        </summary>
        <div className="item-fields">
          <Stepper label="Séries" value={prescription.sets} {...limits.sets} onStep={(d) => set({ sets: prescription.sets + d })} />
          {value(`Mínimo de ${unit}`, 'min')}
          {value(`Máximo de ${unit}`, 'max')}
          {value('Meta do próximo treino', 'target', prescription)}
          <label>
            Esforço (RPE)
            <select value={prescription.targetRpe} onChange={(event) => set({ targetRpe: Number(event.target.value) })}>
              {rpeOptions(prescription.targetRpe).map((rpe) => (
                <option key={rpe} value={rpe}>
                  {formatRpe(rpe)}
                </option>
              ))}
            </select>
          </label>
          <p className="hint">10 é o seu máximo. Em 8, você ainda conseguiria mais 2 repetições ou alguns segundos.</p>
          <label>
            Descanso
            <select value={prescription.restSeconds} onChange={(event) => set({ restSeconds: Number(event.target.value) })}>
              {[...new Set([0, ...restOptions(prescription.restSeconds)])].map((seconds) => (
                <option key={seconds} value={seconds}>
                  {seconds === 0 ? 'Sem descanso' : describeRest(seconds)}
                </option>
              ))}
            </select>
          </label>
          <div className="options">
            {exercise && (
              <Link to={`/exercicio/${exercise.id}`} className="link">
                Ver exercício
              </Link>
            )}
            <button type="button" className="link" disabled={first} onClick={() => onMove(-1)}>
              Subir
            </button>
            <button type="button" className="link" disabled={last} onClick={() => onMove(1)}>
              Descer
            </button>
            <button type="button" className="link" disabled={only} onClick={onRemove}>
              Remover
            </button>
          </div>
          {only && <p className="hint">Um treino precisa de pelo menos um exercício. Para trocar, adicione outro antes de remover este.</p>}
        </div>
      </details>
    </li>
  );
}
