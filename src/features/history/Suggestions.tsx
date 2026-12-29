import { useState } from 'react';
import { applyTarget, changesWorkout, suggest, swapExercise, type Suggestion } from '../../domain/progression/progression.ts';
import type { Workout, WorkoutItem } from '../../domain/schemas/workout.ts';
import { nextInstant } from '../../domain/workouts/workout.ts';
import { useAccount } from '../account/account.ts';
import { Thumb } from '../demos/Thumb.tsx';
import { useLibrary } from '../library/library.ts';
import { useDevice } from '../session/device.ts';
import { describeSuggestion } from './describe.ts';

interface SuggestionsProps {
  workout: Workout;
  /** Só os exercícios feitos neste treino, com o motivo mesmo quando a meta não muda. Sem isso, só o que dá para aplicar. */
  only?: ReadonlySet<string>;
  onChange: (items: WorkoutItem[]) => void;
}

/** O app propõe e a pessoa decide. Nada muda no treino sem um toque. */
export function Suggestions({ workout, only, onChange }: SuggestionsProps) {
  const { catalog, history } = useLibrary();
  const account = useAccount();
  const device = useDevice();
  const [now] = useState(() => Date.now());
  const [ignored, setIgnored] = useState<readonly string[]>([]);
  if (!history) return null;

  const profile = account.status === 'signed-in' && account.profile.status === 'ready' ? account.profile.profile : null;
  const context = { catalog, sessions: history, equipment: profile?.equipment ?? [], now };
  const cards = workout.items.flatMap((item) => {
    if (only && !only.has(item.exerciseId)) return [];
    const exercise = catalog.get(item.exerciseId);
    const suggestion = suggest(item, workout, context);
    if (!exercise || !suggestion) return [];
    // Ignorar vale até o próximo treino concluído com o exercício.
    const last = history.find((s) => s.status === 'completed' && s.items.some((i) => i.exerciseId === item.exerciseId && i.sets.length > 0));
    const key = `${last?.id}:${item.exerciseId}`;
    const actionable = changesWorkout(suggestion, item) && !ignored.includes(key) && !device.isIgnored(key);
    if (!only && !actionable) return [];
    return [{ item, exercise, suggestion, key, actionable }];
  });
  if (cards.length === 0) return null;

  const ignore = (key: string) => {
    device.ignore(key);
    setIgnored((before) => [...before, key]);
  };

  return (
    <section aria-labelledby="suggestions">
      <h2 id="suggestions">Para o próximo treino</h2>
      <ul className="blocks">
        {cards.map(({ item, exercise, suggestion, key, actionable }) => {
          const { title, reason } = describeSuggestion(suggestion, exercise, catalog);
          return (
            <li key={item.exerciseId} className="block with-thumb" aria-label={exercise.name}>
              <Thumb {...exercise} />
              <span>{exercise.name}</span>
              <strong>{title}</strong>
              <span>{reason}</span>
              {actionable && (
                <div className="options">
                  <Accept suggestion={suggestion} item={item} workout={workout} onChange={onChange} />
                  <button type="button" className="link" onClick={() => ignore(key)}>
                    Ignorar
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface AcceptProps extends Pick<SuggestionsProps, 'workout' | 'onChange'> {
  suggestion: Suggestion;
  item: WorkoutItem;
}

function Accept({ suggestion, item, workout, onChange }: AcceptProps) {
  const { catalog } = useLibrary();
  if ('next' in suggestion) {
    return (
      <button type="button" className="primary" onClick={() => onChange(applyTarget(workout.items, item.exerciseId, suggestion.next))}>
        Aceitar
      </button>
    );
  }
  return suggestion.exerciseIds.map((id) => (
    <button key={id} type="button" className="primary" onClick={() => onChange(swapExercise(workout.items, item.exerciseId, id, catalog))}>
      Trocar por {catalog.get(id)?.name}
    </button>
  ));
}

/** Aplica sobre a versão mais recente do treino e grava. */
export function useApplySuggestion(workout: Workout) {
  const { saveWorkout } = useLibrary();
  return (items: WorkoutItem[]) => saveWorkout({ ...workout, items, updatedAt: nextInstant(workout.updatedAt, Date.now()) });
}
