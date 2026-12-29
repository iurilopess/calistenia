import { collection, doc, onSnapshot, setDoc, type Firestore } from 'firebase/firestore';
import { z } from 'zod';
import type { Collection } from '../../domain/ports.ts';

/** Registros em users/{conta}/{name}/{id}, validados na leitura e na gravação. */
export function firestoreCollection<T extends { id: string }>(db: Firestore, name: string, schema: z.ZodType<T>): Collection<T> {
  return {
    subscribe: (userId, onChange, onError) =>
      onSnapshot(
        collection(db, 'users', userId, name),
        { includeMetadataChanges: true },
        (snapshot) => {
          const items: T[] = [];
          let unreadable = 0;
          for (const entry of snapshot.docs) {
            const parsed = schema.safeParse(entry.data());
            if (parsed.success) items.push(parsed.data);
            else {
              unreadable += 1;
              console.error(`${name}/${entry.id}\n${z.prettifyError(parsed.error)}`);
            }
          }
          onChange({
            items,
            unreadable,
            confirmed: !snapshot.metadata.fromCache,
            synced: !snapshot.metadata.hasPendingWrites,
          });
        },
        onError,
      ),
    save: async (userId, item) => setDoc(doc(db, 'users', userId, name, item.id), schema.parse(item) as object),
  };
}
