// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Backend, ProfileSnapshot } from '../../domain/ports.ts';
import { DeviceContext } from '../session/device.ts';
import { toProfileState } from './account.ts';
import { AccountPage } from './AccountPage.tsx';
import { AccountProvider } from './AccountProvider.tsx';
import { describeRest, restOptions } from './profile-options.ts';

const user = { id: 'ana', email: 'ana@example.com' };
const profile = { displayName: 'Ana', equipment: ['bar' as const], defaultRestSeconds: 90 };

function fakeBackend(snapshot: ProfileSnapshot, overrides: Partial<Backend> = {}): Backend {
  return {
    auth: {
      subscribe: (onChange) => (onChange(user), () => {}),
      signUp: vi.fn(), signIn: vi.fn(), resetPassword: vi.fn(), signOut: vi.fn(async () => {}),
    },
    profiles: { subscribe: (_, onChange) => (onChange(snapshot), () => {}), save: vi.fn(async () => {}) },
    workouts: { subscribe: () => () => {}, save: vi.fn(), remove: vi.fn() },
    sessions: { subscribe: () => () => {}, save: vi.fn(), remove: vi.fn() },
    exercises: { subscribe: () => () => {}, save: vi.fn() },
    hasUnsentChanges: async () => false,
    ...overrides,
  };
}

function open(backend: Backend | null) {
  const load = backend && (async () => backend);
  render(
    <MemoryRouter>
      <DeviceContext value={{ keepAwake: null, prepareSound: vi.fn(), ring: vi.fn(), loadRest: () => null, saveRest: vi.fn(), isIgnored: () => false, ignore: vi.fn(), loadTheme: () => 'light', saveTheme: vi.fn() }}>
      <AccountProvider load={load}>
        <AccountPage />
      </AccountProvider>
      </DeviceContext>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('estado do perfil', () => {
  it('não confunde perfil ausente com falta de conexão', () => {
    expect(toProfileState({ profile: null, confirmed: false, synced: true }).status).toBe('offline');
    expect(toProfileState({ profile: null, confirmed: true, synced: true }).status).toBe('missing');
  });
});

describe('tela da conta', () => {
  it('avisa quando não há serviço de contas', () => {
    open(null);
    expect(screen.getByText(/ainda não estão disponíveis/)).toBeTruthy();
  });

  it('offline e sem cópia local, não oferece criar outro perfil', async () => {
    open(fakeBackend({ profile: null, confirmed: false, synced: true }));
    expect(await screen.findByText(/Conecte-se à internet para carregar/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salvar perfil' })).toBeNull();
  });

  it('exige pelo menos um equipamento', async () => {
    const backend = fakeBackend({ profile: null, confirmed: true, synced: true });
    open(backend);
    fireEvent.change(await screen.findByLabelText('Como quer ser chamado'), { target: { value: 'Ana' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(screen.getByRole('alert').textContent).toMatch(/pelo menos um/);
    expect(backend.profiles.save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Argolas'));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(backend.profiles.save).toHaveBeenCalledWith('ana', { displayName: 'Ana', equipment: ['rings'], defaultRestSeconds: 90 });
  });

  it('informa alteração ainda não enviada', async () => {
    open(fakeBackend({ profile, confirmed: false, synced: false }));
    expect(await screen.findByText(/Salvo neste aparelho/)).toBeTruthy();
  });

  it('avisa quando o servidor recusa o perfil', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const backend = fakeBackend({ profile, confirmed: true, synced: true });
    backend.profiles.save = async () => Promise.reject(new Error('negado'));
    open(backend);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar perfil' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(await screen.findByText(/não foi salvo/)).toBeTruthy();
  });

  it('só sai com alterações pendentes depois de confirmar', async () => {
    const backend = fakeBackend({ profile, confirmed: false, synced: false }, { hasUnsentChanges: async () => true });
    open(backend);
    fireEvent.click(await screen.findByRole('button', { name: 'Sair da conta' }));
    const leave = await screen.findByRole('button', { name: /Sair e perder/ });
    expect(backend.auth.signOut).not.toHaveBeenCalled();
    fireEvent.click(leave);
    expect(backend.auth.signOut).toHaveBeenCalledOnce();
  });
});

describe('descanso', () => {
  it.each([[0, '0 s'], [45, '45 s'], [90, '1 min 30 s'], [120, '2 min']])('%i s', (seconds, text) => {
    expect(describeRest(seconds)).toBe(text);
  });
  it('mantém um valor fora da lista', () => expect(restOptions(75)).toEqual([30, 45, 60, 75, 90, 120, 180, 240]));
});
