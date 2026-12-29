import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main>
      <title>Página não encontrada · Calistenia</title>
      <header className="hero">
        <h1>Página não encontrada</h1>
      </header>
      <p className="empty">
        <Link to="/">Ver todos os exercícios</Link>
      </p>
    </main>
  );
}
