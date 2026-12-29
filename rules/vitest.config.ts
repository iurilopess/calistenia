import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['rules/**/*.test.ts'], hookTimeout: 20_000 } });
