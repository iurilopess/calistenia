import { Route, Routes } from 'react-router';
import type { Backend } from '../domain/ports.ts';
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
import { InstallGuide } from '../features/install/InstallGuide.tsx';
import { UpdatePrompt } from '../features/install/UpdatePrompt.tsx';

interface AppProps {
  installable: boolean;
  loadBackend: (() => Promise<Backend>) | null;
}

export function App({ installable, loadBackend }: AppProps) {
  return (
    <AccountProvider load={loadBackend}>
      <LibraryProvider catalog={catalog}>
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/exercicio/novo" element={<ExerciseFormPage />} />
          <Route path="/exercicio/:id" element={<ExercisePage />} />
          <Route path="/exercicio/:id/editar" element={<ExerciseFormPage />} />
          <Route path="/treinos" element={<WorkoutsPage />} />
          <Route path="/treinos/:id" element={<WorkoutPage />} />
          <Route path="/conta" element={<AccountPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </LibraryProvider>
      {installable && (
        <div className="notices">
          <UpdatePrompt />
          <InstallGuide />
        </div>
      )}
    </AccountProvider>
  );
}
