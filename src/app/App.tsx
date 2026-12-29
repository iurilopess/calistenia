import { Route, Routes } from 'react-router';
import type { Backend } from '../domain/ports.ts';
import { catalog } from '../data/catalog.ts';
import { CatalogPage } from '../features/catalog/CatalogPage.tsx';
import { ExercisePage } from '../features/catalog/ExercisePage.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';
import { AccountLink } from '../features/account/AccountLink.tsx';
import { AccountPage } from '../features/account/AccountPage.tsx';
import { AccountProvider } from '../features/account/AccountProvider.tsx';
import { InstallGuide } from '../features/install/InstallGuide.tsx';
import { UpdatePrompt } from '../features/install/UpdatePrompt.tsx';

interface AppProps {
  installable: boolean;
  loadBackend: (() => Promise<Backend>) | null;
}

export function App({ installable, loadBackend }: AppProps) {
  return (
    <AccountProvider load={loadBackend}>
      <Routes>
        <Route path="/" element={<CatalogPage catalog={catalog} account={<AccountLink />} />} />
        <Route path="/exercicio/:id" element={<ExercisePage catalog={catalog} />} />
        <Route path="/conta" element={<AccountPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      {installable && (
        <div className="notices">
          <UpdatePrompt />
          <InstallGuide />
        </div>
      )}
    </AccountProvider>
  );
}
