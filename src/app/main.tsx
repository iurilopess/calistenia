import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router';
import '../ui/styles.css';
import { App } from './App.tsx';
import { chooseBackend } from './backend.ts';

const root = document.getElementById('root');
if (!root) throw new Error('Elemento #root não encontrado');

// A prévia roda em uma página isolada, sem endereço próprio nem instalação.
const preview = import.meta.env.MODE === 'preview-page';
const loadBackend = chooseBackend(import.meta.env);
const Router = preview ? MemoryRouter : BrowserRouter;

createRoot(root).render(
  <StrictMode>
    <Router {...(!preview && { basename: import.meta.env.BASE_URL })}>
      <App installable={!preview} loadBackend={loadBackend} />
    </Router>
  </StrictMode>,
);
