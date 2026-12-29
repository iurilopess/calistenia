import type { ReactNode } from 'react';

interface ChipProps {
  pressed: boolean;
  /** Dá ao botão a cor do grupo. */
  group?: string;
  onClick: () => void;
  children: ReactNode;
}

export function Chip({ pressed, group, onClick, children }: ChipProps) {
  return (
    <button type="button" className="chip" data-group={group} aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}
