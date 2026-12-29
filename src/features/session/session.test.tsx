// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCatalog } from '../../domain/catalog/catalog.ts';
import type { Device } from '../../domain/ports.ts';
import type { Session } from '../../domain/schemas/session.ts';
import { startSession } from '../../domain/session/session.ts';
import type { Rest } from '../../domain/timer/timer.ts';
import { addItem } from '../../domain/workouts/workout.ts';
import { LibraryContext, type Library } from '../library/library.ts';
import { DeviceContext } from './device.ts';
import { SessionPage } from './SessionPage.tsx';

const make = (id: string, name: string, unilateral = false) => ({
  id, name, category: 'legs' as const, equipment: ['floor' as const], metric: { kind: 'reps' as const, unilateral }, prerequisites: [],
});
const squat = make('squat', 'Agachamento');
const pistol = make('pistol', 'Pistol', true);
const catalog = createCatalog([squat, pistol]);
const NOW = Date.parse('2026-12-29T12:00:00.000Z');
const items = addItem(addItem([], squat, 60), pistol, 0);
const workout = { id: 'treino-a', name: 'Pernas', updatedAt: '2026-12-29T00:00:00.000Z', items };

const rests = new Map<string, Rest>();
const release = vi.fn();
const device = {
  keepAwake: vi.fn(() => release),
  prepareSound: vi.fn(),
  ring: vi.fn(),
  loadRest: (id: string) => rests.get(id) ?? null,
  saveRest: (id: string, rest: Rest | null) => void (rest ? rests.set(id, rest) : rests.delete(id)),
  isIgnored: () => false, ignore: vi.fn(), loadTheme: () => 'light',
  saveTheme: vi.fn(),
} satisfies Device;

const saveSession = vi.fn<(session: Session) => void>();
const removeSession = vi.fn();
const last = () => saveSession.mock.lastCall?.[0] as Session;

function open(session = startSession(workout, catalog, 'sessao-1', NOW) as Session) {
  const library: Library = {
    status: 'ready', catalog, own: new Map(), workouts: [workout], sessions: [session], history: [], sessionsFailed: false, confirmed: true,
    saveState: 'synced', unreadable: 0, saveFailed: false, saveWorkout: vi.fn(), removeWorkout: vi.fn(), saveExercise: vi.fn(), saveSession, removeSession,
  };
  return render(
    <MemoryRouter initialEntries={['/sessao/sessao-1']}>
      <LibraryContext value={library}>
        <DeviceContext value={device}>
          <Routes>
            <Route path="/sessao/:id" element={<SessionPage />} />
            <Route path="/treinos" element={<p>Lista de treinos</p>} />
          </Routes>
        </DeviceContext>
      </LibraryContext>
    </MemoryRouter>,
  );
}
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** O relógio anda sem o app rodar, como com a tela bloqueada. */
const sleep = (ms: number) => vi.setSystemTime(Date.now() + ms);

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  rests.clear();
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('registro de séries', () => {
  it('grava valor, RPE e falha técnica a cada série e começa o descanso', () => {
    open();
    fireEvent.change(screen.getByLabelText('Repetições, valor'), { target: { value: '7' } });
    fireEvent.change(screen.getByLabelText('Esforço (RPE)'), { target: { value: '8.5' } });
    fireEvent.click(screen.getByLabelText('A forma quebrou'));
    tap('Concluir série');
    expect(last().items[0]?.sets).toEqual([
      { result: { kind: 'bilateral', value: 7 }, rpe: 8.5, technicalFailure: true, completedAt: '2026-12-29T12:00:00.000Z' },
    ]);
    expect(screen.getByRole('timer').textContent).toBe('1:00');
    expect(screen.getByText(/Série 2 de 3/)).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('A forma quebrou').checked).toBe(false);
  });

  it('exercício unilateral registra os dois lados, e sem descanso previsto não abre o cronômetro', () => {
    open();
    tap('Fazer agora');
    tap('Diminuir lado direito');
    tap('Concluir série');
    expect(last().items[1]?.sets[0]?.result).toEqual({ kind: 'unilateral', left: 8, right: 7 });
    expect(screen.queryByRole('timer')).toBeNull();
  });

  it('corrigir desfaz a última série e traz os valores de volta', () => {
    open();
    fireEvent.change(screen.getByLabelText('Repetições, valor'), { target: { value: '15' } });
    tap('Concluir série');
    tap('Corrigir última série');
    expect(last().items[0]?.sets).toHaveLength(0);
    expect(screen.getByLabelText<HTMLInputElement>('Repetições, valor').value).toBe('15');
  });

  it('faz todas as séries, conclui e mostra o resumo', () => {
    open();
    for (let i = 0; i < 6; i++) {
      tap('Concluir série');
      sleep(120_000);
    }
    expect(screen.queryByRole('timer')).toBeNull();
    tap('Concluir treino');
    expect(last()).toMatchObject({ status: 'completed', endedAt: '2026-12-29T12:12:00.000Z' });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Treino concluído');
    expect(screen.getByText(/Pernas · 12 min/)).toBeTruthy();
    expect(release).toHaveBeenCalled();
  });

  it('sair sem registrar nada não deixa rastro', () => {
    open();
    tap('Abandonar treino');
    tap('Sair do treino');
    expect(removeSession).toHaveBeenCalledWith('sessao-1');
    expect(saveSession).not.toHaveBeenCalled();
    expect(screen.getByText('Lista de treinos')).toBeTruthy();
  });

  it('abandonar guarda o que foi feito', () => {
    open();
    tap('Concluir série');
    tap('Abandonar treino');
    tap('Abandonar');
    expect(last().status).toBe('abandoned');
    expect(rests.size).toBe(0);
  });
});

describe('cronômetro', () => {
  it('toca uma vez quando acaba com o app na tela', () => {
    open();
    tap('Concluir série');
    pass(59_000);
    expect(device.ring).not.toHaveBeenCalled();
    pass(5_000);
    expect(device.ring).toHaveBeenCalledOnce();
    expect(screen.getByText(/Descanso encerrado/)).toBeTruthy();
  });

  it('volta certo depois da tela bloqueada, sem tocar atrasado', () => {
    open();
    tap('Concluir série');
    sleep(40_000);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(screen.getByRole('timer').textContent).toBe('0:20');
    sleep(300_000);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(screen.getByText(/Descanso encerrado/)).toBeTruthy();
    expect(device.ring).not.toHaveBeenCalled();
  });

  it('pausa, soma 15 segundos, continua e pula', () => {
    open();
    tap('Concluir série');
    pass(10_000);
    tap('Pausar');
    pass(30_000);
    expect(screen.getByRole('timer').textContent).toBe('0:50');
    tap('Mais 15 s');
    tap('Continuar');
    pass(5_000);
    expect(screen.getByRole('timer').textContent).toBe('1:00');
    tap('Pular');
    expect(screen.queryByRole('timer')).toBeNull();
  });

  it('reabrir a página retoma a sessão e o descanso', () => {
    const first = open();
    tap('Concluir série');
    first.unmount();
    sleep(15_000);
    open(last());
    expect(screen.getByRole('timer').textContent).toBe('0:45');
    expect(screen.getByText(/Série 2 de 3/)).toBeTruthy();
  });
});
