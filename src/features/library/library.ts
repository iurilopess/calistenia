import { createContext, useContext } from 'react';
import type { Catalog } from '../../domain/catalog/catalog.ts';
import type { EndedSession, Session } from '../../domain/schemas/session.ts';
import type { CustomExercise, Workout } from '../../domain/schemas/workout.ts';

/** Treinos e exercícios da pessoa, junto com o catálogo. */
export interface Library {
  status: 'signed-out' | 'loading' | 'ready' | 'error';
  /** Catálogo do app mais os exercícios próprios, inclusive arquivados. */
  catalog: Catalog;
  /** Exercícios próprios por id. */
  own: ReadonlyMap<string, CustomExercise>;
  workouts: readonly Workout[];
  /** Treinos em andamento, do mais recente ao mais antigo. Nulo enquanto não carregam. */
  sessions: readonly Session[] | null;
  /** Treinos terminados, inclusive abandonados, do mais recente ao mais antigo. Nulo enquanto não carregam. */
  history: readonly EndedSession[] | null;
  /** Uma falha aqui não impede de ver o catálogo nem de montar treinos. */
  sessionsFailed: boolean;
  /** Falso quando o servidor ainda não respondeu: podem existir treinos que não estão neste aparelho. */
  confirmed: boolean;
  /** Gravando no aparelho, só no aparelho ou já na conta. */
  saveState: 'saving' | 'local' | 'synced';
  unreadable: number;
  saveFailed: boolean;
  saveWorkout(workout: Workout): void;
  removeWorkout(id: string): void;
  saveSession(session: Session): void;
  removeSession(id: string): void;
  saveExercise(exercise: CustomExercise): void;
}

export const LibraryContext = createContext<Library | null>(null);

export function useLibrary(): Library {
  const library = useContext(LibraryContext);
  if (!library) throw new Error('useLibrary fora de LibraryProvider');
  return library;
}
