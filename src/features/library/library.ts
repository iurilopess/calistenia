import { createContext, useContext } from 'react';
import type { Catalog } from '../../domain/catalog/catalog.ts';
import type { CustomExercise, Workout } from '../../domain/schemas/workout.ts';

/** Treinos e exercícios da pessoa, junto com o catálogo. */
export interface Library {
  status: 'signed-out' | 'loading' | 'ready' | 'error';
  /** Catálogo do app mais os exercícios próprios, inclusive arquivados. */
  catalog: Catalog;
  /** Exercícios próprios por id. */
  own: ReadonlyMap<string, CustomExercise>;
  workouts: readonly Workout[];
  /** Falso quando o servidor ainda não respondeu: podem existir treinos que não estão neste aparelho. */
  confirmed: boolean;
  synced: boolean;
  unreadable: number;
  saveFailed: boolean;
  saveWorkout(workout: Workout): void;
  removeWorkout(id: string): void;
  saveExercise(exercise: CustomExercise): void;
}

export const LibraryContext = createContext<Library | null>(null);

export function useLibrary(): Library {
  const library = useContext(LibraryContext);
  if (!library) throw new Error('useLibrary fora de LibraryProvider');
  return library;
}
