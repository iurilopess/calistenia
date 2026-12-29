import { useState } from 'react';
import type { SessionItem, SetLog, SetResult } from '../../domain/schemas/session.ts';
import { suggestResult } from '../../domain/session/session.ts';
import { Stepper } from '../../ui/Stepper.tsx';
import { formatRpe, rpeOptions } from '../workouts/describe.ts';
import { unitName } from './describe.ts';

interface SetFormProps {
  item: SessionItem;
  /** Série desfeita, para corrigir em vez de preencher de novo. */
  correcting: SetLog | null;
  onLog: (set: Omit<SetLog, 'completedAt'>) => void;
}

const range = { min: 0, max: 3600 };

export function SetForm({ item, correcting, onLog }: SetFormProps) {
  const [result, setResult] = useState<SetResult>(() => correcting?.result ?? suggestResult(item));
  const [rpe, setRpe] = useState<number | null>(correcting?.rpe ?? null);
  const [technicalFailure, setTechnicalFailure] = useState(correcting?.technicalFailure ?? false);

  const field = (label: string, value: number, set: (value: number) => void) => (
    <Stepper label={label} value={value} {...range} onStep={(direction) => set(value + direction)} onType={set} />
  );
  const unit = unitName(item.metric);

  return (
    <div className="item-fields">
      {result.kind === 'bilateral' ? (
        field(unit === 'segundos' ? 'Segundos' : 'Repetições', result.value, (value) => setResult({ ...result, value }))
      ) : (
        <>
          {field('Lado esquerdo', result.left, (left) => setResult({ ...result, left }))}
          {field('Lado direito', result.right, (right) => setResult({ ...result, right }))}
        </>
      )}
      <label>
        Esforço (RPE)
        <select value={rpe ?? ''} onChange={(event) => setRpe(event.target.value === '' ? null : Number(event.target.value))}>
          <option value="">Não informar</option>
          {rpeOptions(rpe ?? 10).map((value) => (
            <option key={value} value={value}>
              {formatRpe(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="check">
        <input type="checkbox" checked={technicalFailure} onChange={(event) => setTechnicalFailure(event.target.checked)} />
        A forma quebrou
      </label>
      {technicalFailure && <p className="hint">Conte só {unit === 'segundos' ? 'os segundos' : 'as repetições'} com boa forma.</p>}
      <button type="button" className="primary wide" onClick={() => onLog({ result, rpe, technicalFailure })}>
        Concluir série
      </button>
    </div>
  );
}
