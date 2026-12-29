// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCatalog } from '../../domain/catalog/catalog.ts';
import type { EndedSession } from '../../domain/schemas/session.ts';
import type { Workout } from '../../domain/schemas/workout.ts';
import { AccountContext } from '../account/account.ts';
import { LibraryContext, type Library } from '../library/library.ts';
import { DeviceContext } from '../session/device.ts';
import { SessionPage } from '../session/SessionPage.tsx';
import { HistoryPage } from './HistoryPage.tsx';

const make = (id: string, name: string, requires?: string) => ({
  id, name, category: 'push' as const, equipment: ['floor' as const], metric: { kind: 'reps' as const, unilateral: false },
  prerequisites: requires ? [{ exerciseId: requires, sets: 3, value: 12 }] : [],
});
const catalog = createCatalog([make('push-up', 'Flexão'), make('diamond', 'Flexão diamante', 'push-up')]);
const prescription = { sets: 3, min: 8, max: 12, target: 8, targetRpe: 8, restSeconds: 90 };
const workout: Workout = { id: 'treino-a', name: 'Treino A', updatedAt: '2026-01-01T00:00:00.000Z', items: [{ exerciseId: 'push-up', prescription }] };
const now = Date.now();
const session = (id: string, daysAgo: number, value: number, status: EndedSession['status'] = 'completed'): EndedSession => {
  const at = new Date(now - daysAgo * 86_400_000).toISOString();
  const set = { result: { kind: 'bilateral' as const, value }, rpe: 7, technicalFailure: false, completedAt: at };
  return {
    id, workoutId: 'treino-a', workoutName: 'Treino A', startedAt: at, endedAt: at, status,
    items: [{ exerciseId: 'push-up', exerciseName: 'Flexão', metric: { kind: 'reps', unilateral: false }, prescription, sets: [set, set, set] }],
  };
};

const saveWorkout = vi.fn<(workout: Workout) => void>();
const removeSession = vi.fn();
const ignore = vi.fn();
function open(path: string, history: EndedSession[], ignored = false) {
  const library = {
    status: 'ready', catalog, own: new Map(), workouts: [workout], sessions: [], history, sessionsFailed: false, confirmed: true,
    saveState: 'synced', unreadable: 0, saveFailed: false, saveWorkout, removeWorkout: vi.fn(), saveExercise: vi.fn(), saveSession: vi.fn(), removeSession,
  } satisfies Library;
  const device = {
    keepAwake: null, prepareSound: vi.fn(), ring: vi.fn(), loadRest: () => null, saveRest: vi.fn(),
    isIgnored: () => ignored, ignore, loadTheme: () => 'light' as const, saveTheme: vi.fn(),
  };
  render(
    <MemoryRouter initialEntries={[path]}>
      <AccountContext value={{ status: 'loading' }}>
        <LibraryContext value={library}>
          <DeviceContext value={device}>
            <Routes>
              <Route path="/historico" element={<HistoryPage />} />
              <Route path="/sessao/:id" element={<SessionPage />} />
            </Routes>
          </DeviceContext>
        </LibraryContext>
      </AccountContext>
    </MemoryRouter>,
  );
}
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.clearAllMocks();
});
afterEach(cleanup);

describe('histórico', () => {
  it('lista os treinos, marca o abandonado e abre o detalhe', () => {
    open('/historico', [session('sessao-2', 1, 8), session('sessao-1', 2, 8, 'abandoned')]);
    const entries = screen.getAllByRole('link', { name: /^Treino A/ });
    expect(entries).toHaveLength(2);
    expect(entries.map((entry) => entry.textContent?.includes('abandonado'))).toEqual([false, true]);
    fireEvent.click(entries[0] as HTMLElement);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Treino concluído');
    expect(screen.getByRole('link', { name: 'Histórico' })).toBeTruthy();
  });

  it('apaga só depois de confirmar', () => {
    open('/sessao/sessao-1', [session('sessao-1', 1, 8)]);
    tap('Apagar do histórico');
    expect(removeSession).not.toHaveBeenCalled();
    tap('Apagar de vez');
    expect(removeSession).toHaveBeenCalledWith('sessao-1');
  });
});

describe('sugestão', () => {
  it('mostra o motivo e só muda o treino ao aceitar', () => {
    open('/sessao/sessao-1', [session('sessao-1', 1, 8)]);
    const card = within(screen.getByRole('listitem', { name: 'Flexão' }));
    expect(card.getByText('Suba para 9 repetições')).toBeTruthy();
    expect(card.getByText(/cumpriu a meta/)).toBeTruthy();
    expect(saveWorkout).not.toHaveBeenCalled();
    tap('Aceitar');
    expect(saveWorkout.mock.lastCall?.[0].items).toEqual([{ exerciseId: 'push-up', prescription: { ...prescription, target: 9 } }]);
  });

  it('ignorar não muda o treino e tira os botões', () => {
    open('/sessao/sessao-1', [session('sessao-1', 1, 8)]);
    tap('Ignorar');
    expect(ignore).toHaveBeenCalledWith('sessao-1:push-up');
    expect(saveWorkout).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Aceitar' })).toBeNull();
  });

  it('propõe a próxima variação depois de duas vezes no topo', () => {
    open('/sessao/sessao-2', [session('sessao-2', 1, 12), session('sessao-1', 3, 12)]);
    tap('Trocar por Flexão diamante');
    expect(saveWorkout.mock.lastCall?.[0].items.map((item) => item.exerciseId)).toEqual(['diamond']);
  });

  it('não aparece em treino antigo nem abandonado', () => {
    open('/sessao/sessao-1', [session('sessao-2', 1, 8), session('sessao-1', 3, 8)]);
    expect(screen.queryByText('Para o próximo treino')).toBeNull();
    cleanup();
    open('/sessao/sessao-3', [session('sessao-3', 0, 8, 'abandoned'), session('sessao-2', 1, 8)]);
    expect(screen.queryByText('Para o próximo treino')).toBeNull();
  });
});
