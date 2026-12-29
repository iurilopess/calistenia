import { defineConfig, devices } from '@playwright/test';

// PW_CHROMIUM aponta para um Chromium já instalado, onde o WebKit não pode ser baixado.
const chromium = process.env.PW_CHROMIUM;

export default defineConfig({
  testDir: 'e2e',
  timeout: 15_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4173', locale: 'pt-BR' },
  projects: chromium
    ? [{ name: 'chromium', use: { ...devices['Pixel 7'], launchOptions: { executablePath: chromium } } }]
    : [{ name: 'webkit', use: { ...devices['iPhone 15'] } }],
  webServer: {
    command: 'vite build --mode e2e && vite preview --mode e2e --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
