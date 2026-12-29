// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCatalog } from '../../domain/catalog/catalog.ts';
import type { Backend, CollectionSnapshot, User } from '../../domain/ports.ts';
import type { CustomExercise, Workout } from '../../domain/schemas/workout.ts';
import { addItem } from '../../domain/workouts/workout.ts';
import { AccountProvider } from '../account/AccountProvider.tsx';
import { LibraryProvider } from '../library/LibraryProvider.tsx';
import { DeviceContext } from '../session/device.ts';
import { WorkoutPage } from './WorkoutPage.tsx';
import { WorkoutsPage } from './WorkoutsPage.tsx';

const make = (id: string, name: string) => ({
  id, name, category: 'push' as const, equipment: ['floor' as const], metric: { kind: 'reps' as const, unilateral: false }, prerequisites: [],
});
const push = make('push-up', 'Flexão');
const dip = make('dip', 'Paralela');
const catalog = createCatalog([push, dip]);
const workout: Workout = {
  id: 'treino-a', name: 'Treino A', updatedAt: '2026-12-01T00:00:00.000Z', items: addItem(addItem([], push, 90), dip, 90),
};

/** Backend que só entrega o que o teste mandar, para simular a ordem de chegada dos dados. */
function fake(workouts: Workout[]) {
  let emit: (snapshot: CollectionSnapshot<Workout>) => void = () => {};
  let changeUser: (user: User | null) => void = () => {};
  const snapshot = (items: Workout[]) => ({ items, unreadable: 0, confirmed: true, synced: true });
  const backend: Backend = {
    auth: {
      subscribe: (onChange) => ((changeUser = onChange), onChange({ id: 'ana', email: 'a@example.com' }), () => {}),
      signUp: vi.fn(), signIn: vi.fn(), resetPassword: vi.fn(), signOut: vi.fn(),
    },
    profiles: { subscribe: () => () => {}, save: vi.fn() },
    workouts: {
      subscribe: (userId, onChange) => {
        emit = onChange;
        if (userId === 'ana') onChange(snapshot(workouts));
        return () => {};
      },
      save: vi.fn(async () => {}),
      remove: vi.fn(async () => {}),
    },
    sessions: { subscribe: () => () => {}, save: vi.fn(), remove: vi.fn() },
    exercises: {
      subscribe: (_, onChange) => (onChange({ items: [] as CustomExercise[], unreadable: 0, confirmed: true, synced: true }), () => {}),
      save: vi.fn(async () => {}),
    },
    hasUnsentChanges: async () => false,
  };
  return { backend, emit: (items: Workout[]) => act(() => emit(snapshot(items))), changeUser: (user: User) => act(() => changeUser(user)) };
}

function open(backend: Backend, entry: string | { pathname: string; state: unknown }) {
  const load = async () => backend;
  render(
    <MemoryRouter initialEntries={[entry]}>
      <AccountProvider load={load}>
        <LibraryProvider catalog={catalog}>
          <DeviceContext value={{ keepAwake: null, prepareSound: vi.fn(), ring: vi.fn(), loadRest: () => null, saveRest: vi.fn(), isIgnored: () => false, ignore: vi.fn(), loadTheme: () => 'light', saveTheme: vi.fn() }}>
          <Routes>
            <Route path="/treinos" element={<WorkoutsPage />} />
            <Route path="/treinos/:id" element={<WorkoutPage />} />
          </Routes>
          </DeviceContext>
        </LibraryProvider>
      </AccountProvider>
    </MemoryRouter>,
  );
}
const lastSaved = (backend: Backend) => vi.mocked(backend.workouts.save).mock.lastCall?.[1];

beforeEach(() => void vi.spyOn(window, 'scrollTo').mockImplementation(() => {}));
afterEach(cleanup);

describe('montagem de treino', () => {
  it('treino novo só é gravado com o primeiro exercício', async () => {
    const { backend } = fake([]);
    open(backend, { pathname: '/treinos/novo-id', state: { isNew: true } });
    fireEvent.change(await screen.findByLabelText('Nome do treino'), { target: { value: 'Pernas' } });
    expect(backend.workouts.save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar exercício' }));
    fireEvent.click(screen.getByRole('button', { name: /Flexão/ }));
    expect(lastSaved(backend)).toMatchObject({ id: 'novo-id', name: 'Pernas', items: [{ exerciseId: 'push-up' }] });
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /Flexão/ }).disabled).toBe(true);
  });

  it('toques seguidos se somam sem esperar a gravação voltar', async () => {
    const { backend } = fake([workout]);
    open(backend, '/treinos/treino-a');
    const first = (await screen.findAllByRole('listitem', { hidden: true }))[0] as HTMLElement;
    const more = within(first).getByRole('button', { name: 'Aumentar séries', hidden: true });
    fireEvent.click(more);
    fireEvent.click(more);
    fireEvent.click(more);
    expect(lastSaved(backend)?.items[0]?.prescription.sets).toBe(6);
    expect(lastSaved(backend)?.items[1]).toEqual(workout.items[1]);
  });

  it('só diz que está salvo depois da confirmação', async () => {
    const { backend, emit } = fake([workout]);
    open(backend, '/treinos/treino-a');
    expect(await screen.findByText(/Tudo salvo/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Nome do treino'), { target: { value: 'B' } });
    expect(screen.getByText('Salvando…')).toBeTruthy();
    emit([lastSaved(backend) as Workout]);
    expect(screen.getByText(/Tudo salvo/)).toBeTruthy();
  });

  it('uma resposta atrasada não desfaz a edição, e uma edição mais nova de outro aparelho aparece', async () => {
    const { backend, emit } = fake([workout]);
    open(backend, '/treinos/treino-a');
    const name = await screen.findByLabelText<HTMLInputElement>('Nome do treino');
    fireEvent.change(name, { target: { value: 'Meu nome' } });
    fireEvent.blur(name);
    emit([workout]);
    expect(name.value).toBe('Meu nome');
    await act(async () => {}); // o servidor confirma a gravação
    emit([{ ...workout, name: 'Do outro aparelho', updatedAt: '2099-01-01T00:00:00.000Z' }]);
    expect(name.value).toBe('Do outro aparelho');
    fireEvent.change(name, { target: { value: 'Por cima' } });
    expect(lastSaved(backend)?.updatedAt).toBe('2099-01-01T00:00:00.001Z');
  });

  it('nome vazio não é gravado e volta ao anterior', async () => {
    const { backend } = fake([workout]);
    open(backend, '/treinos/treino-a');
    const name = await screen.findByLabelText<HTMLInputElement>('Nome do treino');
    fireEvent.change(name, { target: { value: ' ' } });
    expect(backend.workouts.save).not.toHaveBeenCalled();
    fireEvent.blur(name);
    expect(name.value).toBe('Treino A');
  });

  it('só exclui depois de confirmar', async () => {
    const { backend } = fake([workout]);
    open(backend, '/treinos/treino-a');
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir treino' }));
    expect(backend.workouts.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir de vez' }));
    expect(backend.workouts.remove).toHaveBeenCalledWith('ana', 'treino-a');
    expect(screen.getByText('Você ainda não tem treinos.')).toBeTruthy();
  });

  it('avisa quando o servidor recusa a gravação', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { backend } = fake([workout]);
    backend.workouts.save = async () => Promise.reject(new Error('negado'));
    open(backend, '/treinos/treino-a');
    fireEvent.change(await screen.findByLabelText('Nome do treino'), { target: { value: 'B' } });
    expect(await screen.findByText(/não foi salva/)).toBeTruthy();
  });

  it('não mostra os treinos de uma conta para outra', async () => {
    const { backend, changeUser } = fake([workout]);
    open(backend, '/treinos');
    expect(await screen.findByText('Treino A')).toBeTruthy();
    changeUser({ id: 'bia', email: 'b@example.com' });
    expect(screen.queryByText('Treino A')).toBeNull();
    expect(screen.getByText('Carregando…')).toBeTruthy();
  });
});
