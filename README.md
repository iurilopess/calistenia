# Calistenia

App web instalável (PWA) para treinos de calistenia. Funciona sem internet depois da primeira abertura.

Esta é a fatia 1: base do projeto e catálogo de exercícios.

## Rodar

Requer Node 24.12 ou mais novo.

```bash
npm ci
npm run dev
```

## Validar

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install webkit   # só na primeira vez
npm run test:e2e
```

Se o WebKit não puder ser baixado, use um Chromium já instalado: `PW_CHROMIUM=/caminho/do/chrome npm run test:e2e`.

## Organização

- `src/domain`: schemas e regras, sem React. O lint impede que importe outras camadas.
- `src/data`: exercícios embutidos. Um dado inválido impede o app de abrir e quebra os testes.
- `src/features`: catálogo e instalação.
- `src/app`: rotas e inicialização.
- `src/ui`: componentes visuais e estilos.
- `e2e`: testes no navegador, inclusive offline.

Para mudar um exercício, edite `src/data/catalog.ts`. Não troque o `id` de um exercício já publicado: o histórico vai se referir a ele.
