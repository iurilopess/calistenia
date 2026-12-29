# Calistenia

App web instalável (PWA) para treinos de calistenia. Funciona sem internet depois da primeira abertura.

Pronto até aqui: catálogo de exercícios (fatia 1), conta com login e perfil, exercícios próprios e montagem de treinos (fatia 2), execução do treino com descanso (fatia 3), ilustrações dos exercícios, histórico e sugestão de progressão (fatia 4). As regras de progressão ficam em `src/domain/progression`.

## Rodar

Requer Node 24.12 ou mais novo.

```bash
npm ci
npm run dev
```

Sem configuração do Firebase, o app abre só com o catálogo. Para usar contas, copie `.env.example` para `.env.local` e preencha.

## Validar

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install webkit   # só na primeira vez
npm run test:e2e
npm run test:rules              # quem pode ler e gravar
```

Os dois últimos usam os emuladores do Firebase, que exigem Java 25 ou mais novo. Eles não acessam nenhum projeto real.

Se o WebKit não puder ser baixado, use um Chromium já instalado: `PW_CHROMIUM=/caminho/do/chrome npm run test:e2e`.

## Organização

- `src/domain`: schemas e regras, sem React. O lint impede que importe outras camadas.
- `src/domain/ports.ts`: contratos que a infraestrutura cumpre.
- `src/infra`: Firebase, e uma versão em memória para a prévia.
- `src/data`: exercícios embutidos. Um dado inválido impede o app de abrir e quebra os testes.
- `src/features`: catálogo, conta e instalação.
- `src/app`: rotas e inicialização.
- `src/ui`: componentes visuais e estilos.
- `e2e`: testes no navegador, inclusive offline.

As ilustrações ficam em `public/demos` e o mapa delas em `src/data/demos.ts`. Cada origem tem sua licença: veja `CREDITS.md`.

Para mudar um exercício, edite `src/data/catalog.ts`. Não troque o `id` de um exercício já publicado: o histórico se refere a ele.

`firestore.rules` repete os limites do schema de perfil. Ao mudar `src/domain/schemas/profile.ts`, mude os dois.

## Publicar

`.github/workflows/publish.yml` valida e publica no GitHub Pages a cada envio para `main`, sem chaves nem senhas.
As regras de acesso são publicadas à parte: cole `firestore.rules` na aba Rules do Firestore e toque em Publish.
