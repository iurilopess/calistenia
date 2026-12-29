import { useState } from 'react';
import { Link } from 'react-router';
import { demos, demoSources } from '../../data/demos.ts';
import { demoUrl } from './url.ts';

interface DemoProps {
  exercise: { id: string; name: string };
}

/** Demonstração do exercício. Quem pede menos movimento no aparelho a encontra parada. */
export function Demo({ exercise }: DemoProps) {
  const demo = demos.get(exercise.id);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [failed, setFailed] = useState(false);
  if (!demo) return null;

  const motion = failed ? undefined : demo.motion;
  const source = demoSources[motion ? motion.source : 'desenho'];
  return (
    <figure className="demo">
      <div className="demo-frame">
        {motion ? (
          <img
            src={demoUrl(`${motion.file}.webp`)}
            alt={`Demonstração: ${exercise.name}`}
            className="demo-motion"
            style={{
              animationDuration: `${motion.seconds}s`,
              animationTimingFunction: `steps(${motion.frames}, jump-none)`,
              animationPlayState: playing ? 'running' : 'paused',
            }}
            onError={() => setFailed(true)}
          />
        ) : (
          <img src={demoUrl(`${demo.drawing}.svg`)} alt={`Desenho: ${exercise.name}`} className="demo-drawing" />
        )}
      </div>
      <figcaption>
        {demo.note && <p>{demo.note}</p>}
        <div className="demo-bar">
          <Link to="/creditos">
            {motion ? 'Animação' : 'Desenho'}: {source.title}, {source.license}
          </Link>
          {motion && (
            <button type="button" className="link" onClick={() => setPlaying(!playing)}>
              {playing ? 'Parar animação' : 'Animar'}
            </button>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
