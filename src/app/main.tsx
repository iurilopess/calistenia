import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router';
import '../ui/styles.css';
import { createBrowserDevice } from '../infra/device/browser.ts';
import { App } from './App.tsx';
import { chooseBackend } from './backend.ts';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root não encontrado');

// A prévia roda em uma página isolada, sem endereço próprio nem instalação.
const preview = import.meta.env.MODE === 'preview-page';
const loadBackend = chooseBackend(import.meta.env);
const device = createBrowserDevice();
const Router = preview ? MemoryRouter : BrowserRouter;

createRoot(root).render(
  <StrictMode>
    <Router {...(!preview && { basename: import.meta.env.BASE_URL })}>
      <App installable={!preview} loadBackend={loadBackend} device={device} />
    </Router>
  </StrictMode>,
);
