import { Route, Routes } from 'react-router';
import { catalog } from '../data/catalog.ts';
import { CatalogPage } from '../features/catalog/CatalogPage.tsx';
import { ExercisePage } from '../features/catalog/ExercisePage.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';
import { InstallGuide } from '../features/install/InstallGuide.tsx';
import { UpdatePrompt } from '../features/install/UpdatePrompt.tsx';

export function App({ installable }: { installable: boolean }) {
  return (
    <>
      <Routes>
        <Route path="/" element={<CatalogPage catalog={catalog} />} />
        <Route path="/exercicio/:id" element={<ExercisePage catalog={catalog} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {installable && (
        <div className="notices">
          <UpdatePrompt />
          <InstallGuide />
        </div>
      )}
    </>
  );
}
