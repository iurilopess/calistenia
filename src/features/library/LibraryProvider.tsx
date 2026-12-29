import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { extendCatalog, type Catalog } from '../../domain/catalog/catalog.ts';
import type { Session } from '../../domain/schemas/session.ts';
import type { CustomExercise, Workout } from '../../domain/schemas/workout.ts';
import { useAccount } from '../account/account.ts';
import { LibraryContext, type Library } from './library.ts';
import { receive, settle, track, type Tracked } from './pending.ts';

interface Data {
  userId: string;
  workouts?: Tracked<Workout>;
  exercises?: Tracked<CustomExercise>;
  sessions?: Tracked<Session>;
  sessionsFailed?: boolean;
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
    const update = (change: (current: Data) => Partial<Data>) =>
      setStored((stored) => {
        const current = stored?.userId === userId ? stored : { userId };
        return { ...current, ...change(current) };
      });
    const failAs = (key: 'failed' | 'sessionsFailed') => (error: unknown) => {
      console.error(error);
      update(() => ({ [key]: true }));
    };
    const stops = [
      backend.workouts.subscribe(
        userId,
        (snapshot) => update((current) => ({ workouts: receive(snapshot, current.workouts?.pending) })),
        failAs('failed'),
      ),
      backend.exercises.subscribe(
        userId,
        (snapshot) => update((current) => ({ exercises: receive(snapshot, current.exercises?.pending) })),
        failAs('failed'),
      ),
      backend.sessions.subscribe(
        userId,
        (snapshot) => update((current) => ({ sessions: receive(snapshot, current.sessions?.pending) })),
        failAs('sessionsFailed'),
      ),
    ];
    return () => stops.forEach((stop) => stop());
  }, [backend, userId]);

  const library = useMemo<Library>(() => {
    const own = data?.exercises?.items ?? [];
    /** Mostra a mudança na hora e grava. Se o servidor recusar, volta a valer o que está no banco. */
    const write = <K extends Key>(key: K, id: string, item: Item<K> | null, operation: () => Promise<void> | undefined) => {
      setStored((current) => current && { ...current, ...edit(current, key, id, item, track), saveFailed: false });
      const finish = (saveFailed: boolean) =>
        setStored((current) => current && { ...current, ...edit(current, key, id, item, settle), ...(saveFailed && { saveFailed }) });
      operation()?.then(
        () => finish(false),
        (error: unknown) => {
          console.error(error);
          finish(true);
        },
      );
    };
    const sessions = data?.sessions && [...data.sessions.items].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const collections = [data?.workouts, data?.exercises, data?.sessions];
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
      sessions: sessions?.filter((session) => session.status === 'in_progress') ?? null,
      history: sessions?.filter((session) => session.status !== 'in_progress') ?? null,
      sessionsFailed: data?.sessionsFailed ?? false,
      confirmed: data?.workouts?.confirmed ?? false,
      saveState: collections.some((c) => c && c.pending.size > 0)
        ? 'saving'
        : collections.every((c) => c?.synced ?? true)
          ? 'synced'
          : 'local',
      unreadable: collections.reduce((total, c) => total + (c?.unreadable ?? 0), 0),
      saveFailed: data?.saveFailed ?? false,
      saveWorkout: (item) => write('workouts', item.id, item, () => backend?.workouts.save(userId ?? '', item)),
      removeWorkout: (id) => write('workouts', id, null, () => backend?.workouts.remove(userId ?? '', id)),
      saveSession: (item) => write('sessions', item.id, item, () => backend?.sessions.save(userId ?? '', item)),
      removeSession: (id) => write('sessions', id, null, () => backend?.sessions.remove(userId ?? '', id)),
      saveExercise: (item) => write('exercises', item.id, item, () => backend?.exercises.save(userId ?? '', item)),
    };
  }, [account.status, backend, base, data, userId]);

  return <LibraryContext value={library}>{children}</LibraryContext>;
}

type Key = 'workouts' | 'exercises' | 'sessions';
type Item<K extends Key> = NonNullable<Data[K]>['items'][number];

function edit<K extends Key>(data: Data, key: K, id: string, item: Item<K> | null, step: typeof track | typeof settle): Partial<Data> {
  const current = data[key] as Tracked<Item<K>> | undefined;
  return current ? { [key]: step(current, id, item) } : {};
}
