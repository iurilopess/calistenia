import { Route, Routes, useMatch } from 'react-router';
import type { Backend, Device } from '../domain/ports.ts';
import { catalog } from '../data/catalog.ts';
import { CatalogPage } from '../features/catalog/CatalogPage.tsx';
import { ExercisePage } from '../features/catalog/ExercisePage.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';
import { AccountPage } from '../features/account/AccountPage.tsx';
import { AccountProvider } from '../features/account/AccountProvider.tsx';
import { LibraryProvider } from '../features/library/LibraryProvider.tsx';
import { ExerciseFormPage } from '../features/library/ExerciseFormPage.tsx';
import { WorkoutPage } from '../features/workouts/WorkoutPage.tsx';
import { WorkoutsPage } from '../features/workouts/WorkoutsPage.tsx';
import { DeviceContext } from '../features/session/device.ts';
import { SessionPage } from '../features/session/SessionPage.tsx';
import { HistoryPage } from '../features/history/HistoryPage.tsx';
import { CreditsPage } from '../features/demos/CreditsPage.tsx';
import { InstallGuide } from '../features/install/InstallGuide.tsx';
import { UpdatePrompt } from '../features/install/UpdatePrompt.tsx';

interface AppProps {
  installable: boolean;
  loadBackend: (() => Promise<Backend>) | null;
  device: Device;
}

export function App({ installable, loadBackend, device }: AppProps) {
  // Nada de avisos nem atualização no meio do treino.
  const training = useMatch('/sessao/:id') !== null;
  return (
    <AccountProvider load={loadBackend}>
      <LibraryProvider catalog={catalog}>
        <DeviceContext value={device}>
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/exercicio/novo" element={<ExerciseFormPage />} />
          <Route path="/exercicio/:id" element={<ExercisePage />} />
          <Route path="/exercicio/:id/editar" element={<ExerciseFormPage />} />
          <Route path="/treinos" element={<WorkoutsPage />} />
          <Route path="/treinos/:id" element={<WorkoutPage />} />
          <Route path="/sessao/:id" element={<SessionPage />} />
          <Route path="/historico" element={<HistoryPage />} />
          <Route path="/conta" element={<AccountPage />} />
          <Route path="/creditos" element={<CreditsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </DeviceContext>
      </LibraryProvider>
      {installable && !training && (
        <div className="notices">
          <UpdatePrompt />
          <InstallGuide />
        </div>
      )}
    </AccountProvider>
  );
}
