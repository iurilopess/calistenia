import { useEffect, useRef, useState } from 'react';
import { extendRest, formatClock, pauseRest, remainingMs, resumeRest, shouldRing, type Rest } from '../../domain/timer/timer.ts';
import { useDevice } from './device.ts';

const TICK_MS = 200;

interface RestPanelProps {
  rest: Rest;
  onChange: (rest: Rest | null) => void;
}

export function RestPanel({ rest, onChange }: RestPanelProps) {
  const device = useDevice();
  const [now, setNow] = useState(() => Date.now());
  const seen = useRef(now);

  useEffect(() => {
    if (rest.status === 'paused') return;
    const update = () => {
      const current = Date.now();
      if (shouldRing(rest, seen.current, current)) device.ring();
      seen.current = current;
      setNow(current);
    };
    const timer = setInterval(update, TICK_MS);
    // Na volta ao app, corrige na hora, sem esperar a próxima batida.
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [rest, device]);

  const left = remainingMs(rest, now);
  const over = left === 0;
  const change = (next: (rest: Rest, now: number) => Rest) => {
    device.prepareSound();
    const current = Date.now();
    seen.current = current;
    setNow(current);
    onChange(next(rest, current));
  };

  return (
    <section className={over ? 'rest over' : 'rest'} aria-label="Descanso">
      <p role="status">{over ? 'Descanso encerrado. Hora da próxima série.' : rest.status === 'paused' ? 'Descanso pausado' : 'Descanso'}</p>
      {!over && (
        <p className="clock" role="timer">
          {formatClock(left)}
        </p>
      )}
      <div className="options">
        {!over && (
          <button type="button" onClick={() => change(rest.status === 'paused' ? resumeRest : pauseRest)}>
            {rest.status === 'paused' ? 'Continuar' : 'Pausar'}
          </button>
        )}
        <button type="button" onClick={() => change(extendRest)}>
          Mais 15 s
        </button>
        <button type="button" onClick={() => onChange(null)}>
          {over ? 'Fechar' : 'Pular'}
        </button>
      </div>
    </section>
  );
}
