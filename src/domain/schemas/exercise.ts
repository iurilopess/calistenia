import { z } from 'zod';

export const Category = z.enum(['push', 'pull', 'legs', 'core', 'skill']);
export const Equipment = z.enum(['floor', 'bar', 'rings']);
export const Metric = z.strictObject({
  kind: z.enum(['reps', 'hold']), // hold = segundos
  unilateral: z.boolean(),
});
export const Id = z.string().regex(/^[a-z0-9-]{3,64}$/); // slug ou UUID
export const Count = z.int().min(0).max(3600);

export const Prerequisite = z.strictObject({
  exerciseId: Id,
  sets: z.int().min(1).max(10),
  value: Count.min(1), // repetições ou segundos, conforme o exercício exigido
});

export const Exercise = z.strictObject({
  id: Id,
  name: z.string().trim().min(1).max(80),
  category: Category,
  equipment: z.array(Equipment).min(1), // qualquer um serve
  metric: Metric,
  prerequisites: z.array(Prerequisite),
});

export type Category = z.infer<typeof Category>;
export type Equipment = z.infer<typeof Equipment>;
export type Metric = z.infer<typeof Metric>;
export type Prerequisite = z.infer<typeof Prerequisite>;
export type Exercise = z.infer<typeof Exercise>;
