import type { Device } from '../../domain/ports.ts';
import { Rest } from '../../domain/timer/timer.ts';

const restKey = (sessionId: string) => `rest:${sessionId}`;

const IGNORED_KEY = 'ignored-suggestions';
function loadIgnored(): unknown[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(IGNORED_KEY) ?? '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function createBrowserDevice(): Device {
  let audio: AudioContext | null = null;

  return {
    keepAwake: 'wakeLock' in navigator ? keepAwake : null,

    prepareSound() {
      audio ??= new AudioContext();
      // O iPhone suspende o som ao bloquear a tela, por isso cada toque tenta religar.
      void audio.resume().catch(() => undefined);
    },

    ring() {
      if (audio?.state !== 'running') return;
      const context = audio;
      for (const [index, frequency] of [660, 660, 880].entries()) {
        const at = context.currentTime + index * 0.25;
        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.frequency.value = frequency;
        volume.gain.setValueAtTime(0.0001, at);
        volume.gain.exponentialRampToValueAtTime(0.4, at + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
        tone.connect(volume).connect(context.destination);
        tone.start(at);
        tone.stop(at + 0.22);
      }
    },

    loadRest(sessionId) {
      try {
        return Rest.safeParse(JSON.parse(localStorage.getItem(restKey(sessionId)) ?? 'null')).data ?? null;
      } catch {
        return null;
      }
    },
    saveRest(sessionId, rest) {
      try {
        if (rest) localStorage.setItem(restKey(sessionId), JSON.stringify(rest));
        else localStorage.removeItem(restKey(sessionId));
      } catch {
        // Sem armazenamento, o descanso só não sobrevive a fechar a página.
      }
    },

    isIgnored: (suggestion) => loadIgnored().includes(suggestion),
    ignore(suggestion) {
      try {
        localStorage.setItem(IGNORED_KEY, JSON.stringify([suggestion, ...loadIgnored()].slice(0, 100)));
      } catch {
        // Sem armazenamento, a sugestão volta na próxima abertura.
      }
    },

    // O index.html já aplicou o tema guardado.
    loadTheme: () => (document.documentElement.dataset.theme === 'device' ? 'device' : 'light'),
    saveTheme(theme) {
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem('theme', theme);
      } catch {
        // Sem armazenamento, a escolha vale até fechar a página.
      }
    },
  };
}

/** O navegador solta a tela sempre que o app sai de vista, por isso o pedido se repete na volta. */
function keepAwake() {
  let active = true;
  let lock: WakeLockSentinel | null = null;
  const request = async () => {
    if (!active || document.visibilityState !== 'visible') return;
    try {
      const next = await navigator.wakeLock.request('screen');
      if (active) lock = next;
      else await next.release();
    } catch {
      // Negado, por exemplo, com pouca bateria. O treino segue sem isso.
    }
  };
  const onVisible = () => void request();
  document.addEventListener('visibilitychange', onVisible);
  void request();
  return () => {
    active = false;
    document.removeEventListener('visibilitychange', onVisible);
    void lock?.release();
  };
}
