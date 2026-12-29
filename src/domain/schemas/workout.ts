import { z } from 'zod';
import { Count, Exercise, Id, Prerequisite } from './exercise.ts';

export const Rpe = z.number().min(1).max(10).multipleOf(0.5);
export const Instant = z.iso.datetime(); // sempre UTC

export const Prescription = z
  .strictObject({
    sets: z.int().min(1).max(10),
    min: Count.min(1),
    max: Count.min(1),
    target: Count.min(1), // meta da próxima execução
    targetRpe: Rpe,
    restSeconds: z.int().min(0).max(600),
  })
  .refine((p) => p.min <= p.target && p.target <= p.max, { error: 'A meta deve ficar entre min e max' });

export const WorkoutItem = z.strictObject({ exerciseId: Id, prescription: Prescription });

export const MAX_ITEMS = 30;

export const Workout = z
  .strictObject({
    id: Id,
    name: z.string().trim().min(1).max(80),
    items: z.array(WorkoutItem).min(1).max(MAX_ITEMS),
    updatedAt: Instant,
  })
  .refine((w) => new Set(w.items.map((i) => i.exerciseId)).size === w.items.length, {
    error: 'Exercício repetido no mesmo treino',
  });

/** Exercício criado pela pessoa. Sem pré-requisitos, para nunca invalidar o catálogo. */
export const CustomExercise = Exercise.extend({
  prerequisites: z.array(Prerequisite).max(0),
  archived: z.boolean(),
});

export type Prescription = z.infer<typeof Prescription>;
export type WorkoutItem = z.infer<typeof WorkoutItem>;
export type Workout = z.infer<typeof Workout>;
export type CustomExercise = z.infer<typeof CustomExercise>;
