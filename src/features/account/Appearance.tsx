import { useState } from 'react';
import { useDevice } from '../session/device.ts';

/** Vale só neste aparelho. O padrão é o tema claro. */
export function Appearance() {
  const device = useDevice();
  const [theme, setTheme] = useState(() => device.loadTheme());
  return (
    <section aria-labelledby="appearance">
      <h2 id="appearance">Aparência</h2>
      <label className="check">
        <input
          type="checkbox"
          checked={theme === 'device'}
          onChange={(event) => {
            const next = event.target.checked ? 'device' : 'light';
            setTheme(next);
            device.saveTheme(next);
          }}
        />
        Seguir o tema do aparelho
      </label>
      <p className="hint">Desligado, o app fica sempre claro. Ligado, ele escurece quando o aparelho está no tema escuro.</p>
    </section>
  );
}
