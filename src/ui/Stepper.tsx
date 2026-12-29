import { useState } from 'react';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onStep: (direction: 1 | -1) => void;
  /** Permite também digitar o número. */
  onType?: (value: number) => void;
}

export function Stepper({ label, value, min, max, onStep, onType }: StepperProps) {
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={`Diminuir ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onStep(-1)}>
        −
      </button>
      {onType ? (
        <input
          inputMode="numeric"
          autoComplete="off"
          aria-label={`${label}, valor`}
          value={text ?? value}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '');
            setText(digits);
            if (digits) onType(Math.min(max, Math.max(min, Number(digits))));
          }}
          onBlur={() => setText(null)}
        />
      ) : (
        <output>{value}</output>
      )}
      <button type="button" aria-label={`Aumentar ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onStep(1)}>
        +
      </button>
    </div>
  );
}
