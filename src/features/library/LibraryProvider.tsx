import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { extendCatalog, type Catalog } from '../../domain/catalog/catalog.ts';
import type { CollectionSnapshot } from '../../domain/ports.ts';
import type { CustomExercise, Workout } from '../../domain/schemas/workout.ts';
import { useAccount } from '../account/account.ts';
import { LibraryContext, type Library } from './library.ts';

interface Data {
  userId: string;
  workouts?: CollectionSnapshot<Workout>;
  exercises?: CollectionSnapshot<CustomExercise>;
  failed?: boolean;
  saveFailed?: boolean;
}

export function LibraryProvider({ catalog: base, children }: { catalog: Catalog; children: ReactNode }) {
  const account = useAccount();
  const backend = account.status === 'signed-in' ? account.backend : null;
  const userId = account.status === 'signed-in' ? account.user.id : null;
  const [stored, setStored] = useState<Data | null>(null);
  // Nunca mostra dados de outra conta enquanto os da atual não chegam.
  const data = stored?.userId === userId ? stored : null;

  useEffect(() => {
    if (!backend || userId === null) return;
    const patch = (change: Partial<Data>) =>
      setStored((current) => ({ ...(current?.userId === userId ? current : { userId }), ...change }));
    const fail = (error: unknown) => {
      console.error(error);
      patch({ failed: true });
    };
    const stops = [
      backend.workouts.subscribe(userId, (workouts) => patch({ workouts }), fail),
      backend.exercises.subscribe(userId, (exercises) => patch({ exercises }), fail),
    ];
    return () => stops.forEach((stop) => stop());
  }, [backend, userId]);

  const library = useMemo<Library>(() => {
    const own = data?.exercises?.items ?? [];
    /** Mostra a mudança na hora, como ainda não enviada, e grava. Se o servidor recusar, a assinatura devolve o valor anterior. */
    const write = (operation: () => Promise<void> | undefined, apply: (current: Data) => Data) => {
      setStored((current) => current && apply({ ...current, saveFailed: false }));
      operation()?.catch((error: unknown) => {
        console.error(error);
        setStored((current) => current && { ...current, saveFailed: true });
      });
    };
    return {
      status:
        account.status === 'loading'
          ? 'loading'
          : account.status !== 'signed-in'
            ? 'signed-out'
            : data?.failed
              ? 'error'
              : data?.workouts && data.exercises
                ? 'ready'
                : 'loading',
      catalog: extendCatalog(base, own),
      own: new Map(own.map((exercise) => [exercise.id, exercise])),
      workouts: [...(data?.workouts?.items ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true })),
      confirmed: data?.workouts?.confirmed ?? false,
      synced: (data?.workouts?.synced ?? true) && (data?.exercises?.synced ?? true),
      unreadable: (data?.workouts?.unreadable ?? 0) + (data?.exercises?.unreadable ?? 0),
      saveFailed: data?.saveFailed ?? false,
      saveWorkout: (workout) =>
        write(() => backend?.workouts.save(userId ?? '', workout), (current) => ({ ...current, ...change(current, 'workouts', (items) => upsert(items, workout)) })),
      removeWorkout: (id) =>
        write(() => backend?.workouts.remove(userId ?? '', id), (current) => ({ ...current, ...change(current, 'workouts', (items) => items.filter((w) => w.id !== id)) })),
      saveExercise: (exercise) =>
        write(() => backend?.exercises.save(userId ?? '', exercise), (current) => ({ ...current, ...change(current, 'exercises', (items) => upsert(items, exercise)) })),
    };
  }, [account.status, backend, base, data, userId]);

  return <LibraryContext value={library}>{children}</LibraryContext>;
}

function change<K extends 'workouts' | 'exercises'>(
  current: Data,
  key: K,
  update: (items: NonNullable<Data[K]>['items']) => NonNullable<Data[K]>['items'],
): Partial<Data> {
  const snapshot = current[key];
  return snapshot ? { [key]: { ...snapshot, items: update(snapshot.items), synced: false } } : {};
}

const upsert = <T extends { id: string }>(items: T[], item: T) => [...items.filter((other) => other.id !== item.id), item];
