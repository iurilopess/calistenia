// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { releaseStorageOnFreeze } from './page-freeze.ts';

it('solta o banco só quando a página é congelada e recomeça na volta', () => {
  const transactions: (EventTarget & { abort: () => void })[] = [];
  class FakeDatabase {
    close = vi.fn();
    transaction() {
      const transaction = Object.assign(new EventTarget(), { abort: vi.fn() });
      transactions.push(transaction);
      return transaction;
    }
  }
  vi.stubGlobal('IDBDatabase', FakeDatabase);
  const reload = vi.fn();
  releaseStorageOnFreeze(reload);
  const fire = (type: string, persisted: boolean) => window.dispatchEvent(new PageTransitionEvent(type, { persisted }));

  const database = new FakeDatabase();
  database.transaction();
  database.transaction();
  transactions[0]?.dispatchEvent(new Event('complete'));

  fire('pageshow', false);
  fire('pagehide', false);
  expect(database.close).not.toHaveBeenCalled();
  expect(reload).not.toHaveBeenCalled();

  fire('pagehide', true);
  expect(transactions[0]?.abort).not.toHaveBeenCalled();
  expect(transactions[1]?.abort).toHaveBeenCalledOnce();
  expect(database.close).toHaveBeenCalledOnce();
  fire('pageshow', true);
  expect(reload).toHaveBeenCalledOnce();
});
