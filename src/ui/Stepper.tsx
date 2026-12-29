interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onStep: (direction: 1 | -1) => void;
}

/** Número ajustado por toques, sem abrir o teclado. */
export function Stepper({ label, value, min, max, onStep }: StepperProps) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={`Diminuir ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onStep(-1)}>
        −
      </button>
      <output>{value}</output>
      <button type="button" aria-label={`Aumentar ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onStep(1)}>
        +
      </button>
    </div>
  );
}
