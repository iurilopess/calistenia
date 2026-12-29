import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import type { Catalog } from '../../domain/catalog/catalog.ts';
import type { Exercise } from '../../domain/schemas/exercise.ts';
import { demos } from '../../data/demos.ts';
import { Demo } from '../demos/Demo.tsx';
import { Thumb } from '../demos/Thumb.tsx';
import { useLibrary } from '../library/library.ts';
import { OwnExerciseActions } from '../library/OwnExerciseActions.tsx';
import { categoryLabel, describeEquipment, describeGoal, describeMetric } from './labels.ts';

export function ExercisePage() {
  const { id = '' } = useParams();
  const { catalog, own, status } = useLibrary();
  const exercise = catalog.get(id);
  const navigate = useNavigate();
  const location = useLocation();
  // Com chaves: em navegadores recentes scrollTo devolve uma Promise, que o React trataria como limpeza.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // Quem abriu o link direto não tem para onde voltar dentro do app.
  const back = () => (location.key === 'default' ? navigate('/') : navigate(-1));

  // Pode ser um exercício próprio que ainda está chegando.
  if (!exercise && status === 'loading') return <p className="empty" role="status">Carregando…</p>;

  if (!exercise) {
    return (
      <main>
        <title>Exercício não encontrado · Calistenia</title>
        <header className="hero">
          <h1>Exercício não encontrado</h1>
        </header>
        <p className="empty">
          <Link to="/">Ver todos os exercícios</Link>
        </p>
      </main>
    );
  }

  const mine = own.get(exercise.id);
  return (
    <main>
      <title>{`${exercise.name} · Calistenia`}</title>
      <header className="hero tinted" data-group={exercise.category}>
        <nav aria-label="Navegação">
          <button type="button" className="back" onClick={back}>
            Voltar
          </button>
        </nav>
        <h1>{exercise.name}</h1>
        <p>{categoryLabel[exercise.category]}</p>
      </header>

      <Demo key={exercise.id} exercise={exercise} />

      <dl className="facts">
        <div>
          <dt>Como contar</dt>
          <dd>{describeMetric(exercise)}</dd>
        </div>
        <div>
          <dt>Onde fazer</dt>
          <dd>{describeEquipment(exercise.equipment)}</dd>
        </div>
      </dl>

      {!mine && !demos.has(exercise.id) && <p className="empty">Ainda sem ilustração: não encontramos uma de uso livre que mostre este exercício exato.</p>}

      {mine ? <OwnExerciseActions exercise={mine} /> : <Progression exercise={exercise} catalog={catalog} />}
    </main>
  );
}

function Progression({ exercise, catalog }: { exercise: Exercise; catalog: Catalog }) {
  const next = catalog.next(exercise.id);
  return (
    <>
      <section aria-labelledby="before">
        <h2 id="before">Antes de começar</h2>
        {exercise.prerequisites.length === 0 ? (
          <p className="note">Não tem pré-requisito. É um ponto de partida.</p>
        ) : (
          <ul className="cards">
            {exercise.prerequisites.map((prerequisite) => {
              const required = catalog.get(prerequisite.exerciseId);
              return (
                required && (
                  <li key={required.id}>
                    <Link to={`/exercicio/${required.id}`} className="card">
                      <Thumb {...required} />
                      <strong>{required.name}</strong>
                      <span>{describeGoal(prerequisite, required)}</span>
                    </Link>
                  </li>
                )
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="after">
        <h2 id="after">Prepara para</h2>
        {next.length === 0 ? (
          <p className="note">É o fim desta progressão no catálogo.</p>
        ) : (
          <ul className="cards">
            {next.map((variation) => (
              <li key={variation.id}>
                <Link to={`/exercicio/${variation.id}`} className="card">
                  <Thumb {...variation} />
                  <strong>{variation.name}</strong>
                  <span>{categoryLabel[variation.category]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
