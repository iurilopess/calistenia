import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const forbid = (files, layers, message, paths = []) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      { paths, patterns: [{ group: layers.map((l) => `**/${l}/**`), message }] },
    ],
  },
});

export default tseslint.config(
  { ignores: ['dist', 'dist-preview', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  forbid(
    ['src/domain/**'],
    ['app', 'features', 'infra', 'ui', 'data'],
    'O domínio não depende de outras camadas.',
    ['react', 'react-dom', 'react-router'].map((name) => ({
      name,
      message: 'O domínio não depende de interface.',
    })),
  ),
  forbid(['src/data/**'], ['app', 'features', 'infra', 'ui'], 'Os dados só conhecem o domínio.'),
  forbid(['src/ui/**'], ['app', 'features', 'infra', 'data'], 'Componentes visuais não conhecem regras do app.'),
  forbid(['src/features/**'], ['app'], 'Funcionalidades não dependem das rotas.'),
);
