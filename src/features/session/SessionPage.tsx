import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import type { ActiveSession, EndedSession, Session, SetLog } from '../../domain/schemas/session.ts';
import { endSession, isItemDone, loggedSets, logSet, missingSets, nextItem, undoSet } from '../../domain/session/session.ts';
import { startRest, type Rest } from '../../domain/timer/timer.ts';
import { demos } from '../../data/demos.ts';
import { Demo } from '../demos/Demo.tsx';
import { Thumb } from '../demos/Thumb.tsx';
import type { Workout } from '../../domain/schemas/workout.ts';
import { describeDay } from '../history/describe.ts';
import { Suggestions, useApplySuggestion } from '../history/Suggestions.tsx';
import { useLibrary } from '../library/library.ts';
import { SaveStatus } from '../library/SaveStatus.tsx';
import { LibraryGate } from '../library/LibraryGate.tsx';
import { describeDuration, describeSet, unitName } from './describe.ts';
import { useDevice } from './device.ts';
import { RestPanel } from './RestPanel.tsx';
import { SetForm } from './SetForm.tsx';

export function SessionPage() {
  const { id = '' } = useParams();
  return <SessionScreen key={id} id={id} />;
}

function SessionScreen({ id }: { id: string }) {
  const library = useLibrary();
  // Depois do primeiro registro vale o que está nesta tela, não o que volta do banco.
  const [local, setLocal] = useState<Session | null>(null);
  const session = local ?? [...(library.sessions ?? []), ...(library.history ?? [])].find((other) => other.id === id);

  const save = (next: Session) => {
    setLocal(next);
    library.saveSession(next);
  };

  if (session && session.status !== 'in_progress') return <Summary session={session} />;
  if (session) return <Running session={session} onChange={save} />;
  return (
    <main>
      <title>Treino · Calistenia</title>
      <header className="hero">
        <Back />
        <h1>Treino</h1>
      </header>
      <LibraryGate purpose="treinar">
        <p className="empty">
          {library.sessionsFailed
            ? 'Não foi possível carregar o treino em andamento. Feche e abra o app para tentar de novo.'
            : library.sessions
              ? 'Este treino foi apagado ou ainda não chegou a este aparelho.'
              : 'Carregando…'}
        </p>
      </LibraryGate>
    </main>
  );
}

const Back = ({ history = false }) => (
  <nav aria-label="Navegação">
    <Link to={history ? '/historico' : '/treinos'} className="back">
      {history ? 'Histórico' : 'Treinos'}
    </Link>
  </nav>
);

function Running({ session, onChange }: { session: ActiveSession; onChange: (session: Session) => void }) {
  const library = useLibrary();
  const device = useDevice();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState(0);
  const [rest, setRest] = useState<Rest | null>(() => device.loadRest(session.id));
  const [correcting, setCorrecting] = useState<SetLog | null>(null);
  const [awake, setAwake] = useState(true);
  const [ending, setEnding] = useState<EndedSession['status'] | null>(null);

  const { keepAwake } = device;
  useEffect(() => (awake && keepAwake ? keepAwake() : undefined), [awake, keepAwake]);

  const current = nextItem(session, chosen);
  const item = current === null ? undefined : session.items[current];
  const missing = missingSets(session);
  const logged = loggedSets(session);

  const changeRest = (next: Rest | null) => {
    setRest(next);
    device.saveRest(session.id, next);
  };

  const log = (set: Omit<SetLog, 'completedAt'>) => {
    if (!item || current === null) return;
    device.prepareSound();
    const now = Date.now();
    const next = logSet(session, current, set, now);
    setCorrecting(null);
    setChosen(current);
    onChange(next);
    changeRest(missingSets(next) === 0 ? null : startRest(item.prescription.restSeconds, now));
  };

  const undo = (index: number) => {
    setCorrecting(session.items[index]?.sets.at(-1) ?? null);
    setChosen(index);
    onChange(undoSet(session, index));
  };

  const end = (status: EndedSession['status']) => {
    device.saveRest(session.id, null);
    if (logged === 0) {
      // Nada foi feito, então não há o que guardar.
      library.removeSession(session.id);
      void navigate('/treinos', { replace: true });
      return;
    }
    onChange(endSession(session, status, Date.now()));
  };

  return (
    <main>
      <title>{`${session.workoutName} · Calistenia`}</title>
      <header className="hero">
        <Back />
        <h1>{session.workoutName}</h1>
        <p>{missing === 0 ? 'Todas as séries feitas' : missing === 1 ? 'Falta 1 série' : `Faltam ${missing} séries`}</p>
      </header>
      {library.saveFailed && (
        <p className="empty error" role="alert">
          A última alteração não foi salva na sua conta. Ela continua nesta tela, e o app tenta de novo na próxima série.
        </p>
      )}
      {rest && <RestPanel rest={rest} onChange={changeRest} />}

      {item ? (
        <section aria-labelledby="current">
          <h2 id="current">{item.exerciseName}</h2>
          <p className="note">
            Série {item.sets.length + 1} de {item.prescription.sets} · meta de {item.prescription.target} {unitName(item.metric)}
            {item.metric.unilateral && ' por lado'}
          </p>
          {demos.has(item.exerciseId) && (
            <details key={item.exerciseId} className="peek">
              <summary>Ver o movimento</summary>
              <Demo exercise={{ id: item.exerciseId, name: item.exerciseName }} />
            </details>
          )}
          <SetForm key={`${item.exerciseId}-${item.sets.length}`} item={item} correcting={correcting} onLog={log} />
        </section>
      ) : (
        <section aria-label="Fim do treino">
          <p>Você fez todas as séries.</p>
          <button type="button" className="primary wide add" onClick={() => end('completed')}>
            Concluir treino
          </button>
        </section>
      )}

      <section aria-labelledby="progress">
        <h2 id="progress">Exercícios</h2>
        <ol className="blocks progress">
          {session.items.map((other, index) => (
            <li key={other.exerciseId} className="block with-thumb" aria-current={index === current ? 'step' : undefined}>
              <Thumb id={other.exerciseId} name={other.exerciseName} category={library.catalog.get(other.exerciseId)?.category} />
              <strong>{other.exerciseName}</strong>
              <span>
                {other.sets.length} de {other.prescription.sets} séries
              </span>
              {other.sets.map((set, i) => (
                <span key={i}>
                  {i + 1}. {describeSet(set, other.metric)}
                </span>
              ))}
              <div className="options">
                {index !== current && !isItemDone(other) && (
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      setCorrecting(null);
                      setChosen(index);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Fazer agora
                  </button>
                )}
                {other.sets.length > 0 && (
                  <button type="button" className="link" onClick={() => undo(index)}>
                    Corrigir última série
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Opções do treino">
        {keepAwake && (
          <label className="check">
            <input type="checkbox" checked={awake} onChange={(event) => setAwake(event.target.checked)} />
            Manter a tela acesa
          </label>
        )}
        <p className="hint">Com a tela bloqueada o descanso continua contando, mas o app não consegue avisar quando ele acaba.</p>
        <SaveStatus />
        {ending ? (
          <>
            <p role="alert">
              {logged === 0
                ? 'Nenhuma série foi registrada. Sair deste treino?'
                : ending === 'completed'
                  ? `${missing === 1 ? 'Falta 1 série' : `Faltam ${missing} séries`}. Concluir mesmo assim?`
                  : 'Abandonar o treino? As séries feitas ficam guardadas, mas ele não conta para a progressão.'}
            </p>
            <div className="options">
              <button type="button" className="secondary" onClick={() => setEnding(null)}>
                Continuar treinando
              </button>
              <button type="button" className="link" onClick={() => end(ending)}>
                {logged === 0 ? 'Sair do treino' : ending === 'completed' ? 'Concluir assim' : 'Abandonar'}
              </button>
            </div>
          </>
        ) : (
          <div className="options">
            {logged > 0 && missing > 0 && (
              <button type="button" className="link" onClick={() => setEnding('completed')}>
                Concluir antes do fim
              </button>
            )}
            <button type="button" className="link" onClick={() => setEnding('abandoned')}>
              Abandonar treino
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function Summary({ session }: { session: EndedSession }) {
  const { saveFailed, catalog, workouts, history, removeSession } = useLibrary();
  const navigate = useNavigate();
  const fromHistory = (useLocation().state as { from?: string } | null)?.from === 'history';
  const [deleting, setDeleting] = useState(false);
  // A sugestão parte do último treino concluído. Em um antigo, ela não faria sentido.
  const latest = history?.find((other) => other.status === 'completed')?.id === session.id;
  const workout = latest ? workouts.find((other) => other.id === session.workoutId) : undefined;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <main>
      <title>{`${session.workoutName} · Calistenia`}</title>
      <header className="hero">
        <Back history={fromHistory} />
        <h1>{session.status === 'completed' ? 'Treino concluído' : 'Treino abandonado'}</h1>
        <p>
          {session.workoutName} · {describeDuration(session.startedAt, session.endedAt)}
        </p>
        <p>{describeDay(session.startedAt)}</p>
      </header>
      {workout && <NextTime workout={workout} session={session} />}
      <section aria-labelledby="done">
        <h2 id="done">Séries feitas</h2>
        <ul className="blocks progress">
          {session.items.map((item) => (
            <li key={item.exerciseId} className="block with-thumb">
              <Thumb id={item.exerciseId} name={item.exerciseName} category={catalog.get(item.exerciseId)?.category} />
              <strong>{item.exerciseName}</strong>
              {item.sets.length === 0 && <span>Nenhuma série</span>}
              {item.sets.map((set, i) => (
                <span key={i}>
                  {i + 1}. {describeSet(set, item.metric)}
                </span>
              ))}
            </li>
          ))}
        </ul>
        {saveFailed ? (
          <p className="note error" role="alert">
            O fim do treino não foi salvo na sua conta.
          </p>
        ) : (
          <SaveStatus />
        )}
      </section>
      <section aria-label="Apagar treino">
        {deleting ? (
          <>
            <p role="alert">Apagar este treino do histórico? Não dá para desfazer, e as próximas sugestões deixam de contar com ele.</p>
            <div className="options">
              <button type="button" className="secondary" onClick={() => setDeleting(false)}>
                Manter
              </button>
              <button
                type="button"
                className="link"
                onClick={() => {
                  removeSession(session.id);
                  void navigate('/historico', { replace: true });
                }}
              >
                Apagar de vez
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="link" onClick={() => setDeleting(true)}>
            Apagar do histórico
          </button>
        )}
      </section>
    </main>
  );
}

function NextTime({ workout, session }: { workout: Workout; session: EndedSession }) {
  const apply = useApplySuggestion(workout);
  const done = new Set(session.items.filter((item) => item.sets.length > 0).map((item) => item.exerciseId));
  return <Suggestions workout={workout} only={done} onChange={apply} />;
}
