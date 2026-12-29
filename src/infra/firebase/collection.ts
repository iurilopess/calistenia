import { collection, deleteDoc, doc, onSnapshot, query, setDoc, type Firestore, type QueryConstraint } from 'firebase/firestore';
import { z } from 'zod';
import type { RemovableCollection } from '../../domain/ports.ts';

/** Registros em users/{conta}/{name}/{id}, validados na leitura e na gravação. */
export function firestoreCollection<T extends { id: string }>(
  db: Firestore,
  name: string,
  schema: z.ZodType<T>,
  ...constraints: QueryConstraint[]
): RemovableCollection<T> {
  return {
    subscribe: (userId, onChange, onError) =>
      onSnapshot(
        query(collection(db, 'users', userId, name), ...constraints),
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
    remove: (userId, id) => deleteDoc(doc(db, 'users', userId, name, id)),
    save: async (userId, item) => setDoc(doc(db, 'users', userId, name, item.id), schema.parse(item) as object),
  };
}
