import { Link } from 'react-router';
import { HISTORY_LIMIT } from '../../domain/ports.ts';
import type { EndedSession } from '../../domain/schemas/session.ts';
import { loggedSets } from '../../domain/session/session.ts';
import { MainNav } from '../account/MainNav.tsx';
import { Thumb } from '../demos/Thumb.tsx';
import { useLibrary } from '../library/library.ts';
import { LibraryGate } from '../library/LibraryGate.tsx';
import { describeDuration } from '../session/describe.ts';
import { describeDay, describeMonth } from './describe.ts';

export function HistoryPage() {
  return (
    <main>
      <title>Histórico · Calistenia</title>
      <header className="hero">
        <MainNav />
        <h1>Histórico</h1>
      </header>
      <LibraryGate purpose="ver seu histórico">
        <Months />
      </LibraryGate>
    </main>
  );
}

function Months() {
  const { history, sessionsFailed, confirmed } = useLibrary();
  if (sessionsFailed) return <p className="empty" role="alert">Não foi possível carregar seu histórico. Feche e abra o app para tentar de novo.</p>;
  if (!history) return <p className="empty" role="status">Carregando…</p>;
  if (history.length === 0) {
    return (
      <p className="empty">
        {confirmed
          ? 'Os treinos que você terminar aparecem aqui.'
          : 'Nenhum treino terminado neste aparelho. Se você já treinou, conecte-se à internet para carregar o histórico.'}
        <br />
        <Link to="/treinos">Ver meus treinos</Link>
      </p>
    );
  }
  const months = new Map<string, EndedSession[]>();
  for (const session of history) {
    const month = describeMonth(session.startedAt);
    months.set(month, [...(months.get(month) ?? []), session]);
  }
  return (
    <>
      {[...months].map(([month, sessions]) => (
        <section key={month} aria-label={month}>
          <h2>{month}</h2>
          <ul className="blocks">
            {sessions.map((session) => (
              <Entry key={session.id} session={session} />
            ))}
          </ul>
        </section>
      ))}
      {history.length >= HISTORY_LIMIT && <p className="empty">Aqui aparecem os {HISTORY_LIMIT} treinos mais recentes. Os anteriores continuam na sua conta.</p>}
    </>
  );
}

function Entry({ session }: { session: EndedSession }) {
  const { catalog } = useLibrary();
  const sets = loggedSets(session);
  const done = session.items.filter((item) => item.sets.length > 0);
  return (
    <li>
      <Link to={`/sessao/${session.id}`} state={{ from: 'history' }} className="block">
        <strong>{session.workoutName}</strong>
        <span>{describeDay(session.startedAt)}</span>
        <span>
          {describeDuration(session.startedAt, session.endedAt)} · {sets === 1 ? '1 série' : `${sets} séries`}
          {session.status === 'abandoned' && ' · abandonado'}
        </span>
        <div className="thumbs">
          {done.slice(0, 4).map((item) => (
            <Thumb key={item.exerciseId} id={item.exerciseId} name={item.exerciseName} category={catalog.get(item.exerciseId)?.category} />
          ))}
        </div>
      </Link>
    </li>
  );
}
