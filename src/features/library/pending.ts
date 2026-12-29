import type { CollectionSnapshot } from '../../domain/ports.ts';

/** Mudanças que o banco do aparelho ainda não confirmou, por id. Nulo é exclusão. */
export type Pending<T> = ReadonlyMap<string, T | null>;

export interface Tracked<T> extends CollectionSnapshot<T> {
  pending: Pending<T>;
  /** Só o que veio do banco. */
  base: readonly T[];
}

/**
 * Junta o que chegou do banco com as mudanças ainda não confirmadas. Uma mudança sai da espera quando o banco devolve
 * exatamente ela, ou quando o item some da lista por ter sido excluído ou por não ser mais visível.
 */
export function receive<T extends { id: string }>(
  snapshot: CollectionSnapshot<T>,
  before: Pending<T> | undefined,
  visible: (item: T) => boolean = () => true,
): Tracked<T> {
  const arrived = new Map(snapshot.items.map((item) => [item.id, item]));
  const pending = new Map<string, T | null>();
  for (const [id, item] of before ?? []) {
    const current = arrived.get(id);
    const confirmed = item === null || !visible(item) ? current === undefined : current !== undefined && same(current, item);
    if (!confirmed) pending.set(id, item);
  }
  return apply(snapshot, pending);
}

export function track<T extends { id: string }>(current: Tracked<T>, id: string, item: T | null): Tracked<T> {
  return apply({ ...current, items: [...current.base] }, new Map(current.pending).set(id, item));
}

/** O servidor aceitou ou recusou a mudança: volta a valer o banco, a não ser que já haja outra mais nova na espera. */
export function settle<T extends { id: string }>(current: Tracked<T>, id: string, item: T | null): Tracked<T> {
  const pending = new Map(current.pending);
  if (pending.get(id) === item) pending.delete(id);
  return apply({ ...current, items: [...current.base] }, pending);
}

function apply<T extends { id: string }>(snapshot: CollectionSnapshot<T>, pending: Pending<T>): Tracked<T> {
  const changed = [...pending.values()].filter((item) => item !== null);
  return { ...snapshot, items: [...snapshot.items.filter((item) => !pending.has(item.id)), ...changed], pending, base: snapshot.items };
}

/** Igualdade de conteúdo, sem depender da ordem dos campos, que o banco não preserva. */
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b);
const canonical = (value: unknown) =>
  JSON.stringify(value, (_, part: unknown) =>
    part !== null && typeof part === 'object' && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  );
