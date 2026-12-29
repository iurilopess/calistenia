import { z } from 'zod';
import { Equipment } from './exercise.ts';

export const Profile = z.strictObject({
  displayName: z.string().trim().min(1).max(40),
  equipment: z.array(Equipment).min(1),
  defaultRestSeconds: z.int().min(0).max(600),
});

export type Profile = z.infer<typeof Profile>;
