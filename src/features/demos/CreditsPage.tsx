import { Link } from 'react-router';
import { demoSources } from '../../data/demos.ts';

export function CreditsPage() {
  return (
    <main>
      <title>Créditos · Calistenia</title>
      <header className="hero">
        <nav aria-label="Navegação">
          <Link to="/" className="back">
            Exercícios
          </Link>
        </nav>
        <h1>Créditos</h1>
        <p>As ilustrações são de autores que permitem o uso livre.</p>
      </header>
      {Object.entries(demoSources).map(([id, source]) => (
        <section key={id} aria-labelledby={`source-${id}`}>
          <h2 id={`source-${id}`}>{source.title}</h2>
          <dl className="details">
            <dt>Autoria</dt>
            <dd>{source.author}</dd>
            <dt>Origem</dt>
            <dd>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.url.replace('https://', '')}
              </a>
            </dd>
            <dt>Licença</dt>
            <dd>
              <a href={source.licenseUrl} target="_blank" rel="noreferrer">
                {source.license}
              </a>
            </dd>
            <dt>Mudanças</dt>
            <dd>{source.changes}</dd>
          </dl>
        </section>
      ))}
    </main>
  );
}
