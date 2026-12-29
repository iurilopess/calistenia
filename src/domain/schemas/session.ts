import { z } from 'zod';
import { Count, Id, Metric } from './exercise.ts';
import { Instant, MAX_ITEMS, Prescription, Rpe } from './workout.ts';

export const SetResult = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('bilateral'), value: Count }),
  z.strictObject({ kind: z.literal('unilateral'), left: Count, right: Count }),
]);

export const SetLog = z.strictObject({
  result: SetResult, // só o que foi feito com boa forma
  rpe: Rpe.nullable(), // null = não informado
  technicalFailure: z.boolean(), // a forma quebrou e a série terminou ali
  completedAt: Instant,
});

/** Nome, métrica e prescrição são cópias do momento do treino. Editar o treino não muda o que já foi feito. */
export const SessionItem = z
  .strictObject({
    exerciseId: Id,
    exerciseName: z.string().min(1).max(80),
    metric: Metric,
    prescription: Prescription,
    sets: z.array(SetLog).max(10),
  })
  .refine((i) => i.sets.every((s) => (s.result.kind === 'unilateral') === i.metric.unilateral), {
    error: 'Resultado incompatível com a métrica',
  });

const base = {
  id: Id,
  workoutId: Id.nullable(),
  workoutName: z.string().min(1).max(80),
  startedAt: Instant,
  items: z.array(SessionItem).min(1).max(MAX_ITEMS),
};

export const Session = z
  .discriminatedUnion('status', [
    z.strictObject({ ...base, status: z.literal('in_progress') }),
    z.strictObject({ ...base, status: z.literal('completed'), endedAt: Instant }),
    z.strictObject({ ...base, status: z.literal('abandoned'), endedAt: Instant }),
  ])
  .refine((s) => s.status === 'in_progress' || Date.parse(s.endedAt) >= Date.parse(s.startedAt), {
    error: 'O término não pode ser anterior ao início',
  });

export type SetResult = z.infer<typeof SetResult>;
export type SetLog = z.infer<typeof SetLog>;
export type SessionItem = z.infer<typeof SessionItem>;
export type Session = z.infer<typeof Session>;
export type ActiveSession = Extract<Session, { status: 'in_progress' }>;
export type EndedSession = Exclude<Session, ActiveSession>;
