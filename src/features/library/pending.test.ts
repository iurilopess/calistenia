import { describe, expect, it } from 'vitest';
import { receive, settle, track } from './pending.ts';

type Item = { id: string; n: number; open?: boolean };
const snapshot = (...items: Item[]) => ({ items, unreadable: 0, confirmed: true, synced: true });
const start = (...items: Item[]) => receive<Item>(snapshot(...items), undefined);

describe('mudanças não confirmadas', () => {
  it('ficam visíveis até o banco devolver exatamente a última', () => {
    let state = track(track(start({ id: 'a', n: 1 }), 'a', { id: 'a', n: 2 }), 'a', { id: 'a', n: 3 });
    state = receive(snapshot({ id: 'a', n: 2 }), state.pending);
    expect(state.items).toEqual([{ id: 'a', n: 3 }]);
    expect(state.pending.size).toBe(1);
    state = receive(snapshot({ n: 3, id: 'a' }), state.pending);
    expect(state.pending.size).toBe(0);
  });

  it('exclusão some na hora e termina quando o item não vem mais', () => {
    let state = track(start({ id: 'a', n: 1 }), 'a', null);
    expect(state.items).toEqual([]);
    state = receive(snapshot({ id: 'a', n: 1 }), state.pending);
    expect(state.items).toEqual([]);
    expect(receive(snapshot(), state.pending).pending.size).toBe(0);
  });

  it('item que deixa de ser visível termina quando sai da lista', () => {
    const visible = (item: Item) => item.open === true;
    const state = track(start({ id: 'a', n: 1, open: true }), 'a', { id: 'a', n: 1, open: false });
    expect(receive(snapshot({ id: 'a', n: 1, open: true }), state.pending, visible).pending.size).toBe(1);
    expect(receive(snapshot(), state.pending, visible).pending.size).toBe(0);
  });

  it('recusada, volta ao que está no banco, mesmo que ele tenha respondido antes do aviso', () => {
    const bad = { id: 'a', n: 2 };
    let state = track(start({ id: 'a', n: 1 }), 'a', bad);
    state = receive(snapshot({ id: 'a', n: 1 }), state.pending);
    expect(settle(state, 'a', bad).items).toEqual([{ id: 'a', n: 1 }]);
  });

  it('a resposta de uma gravação antiga não encerra a mais nova', () => {
    const [first, second] = [{ id: 'a', n: 2 }, { id: 'a', n: 3 }];
    const state = settle(track(track(start({ id: 'a', n: 1 }), 'a', first), 'a', second), 'a', first);
    expect(state.items).toEqual([second]);
    expect(state.pending.size).toBe(1);
  });
});
