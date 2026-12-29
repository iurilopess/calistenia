export interface Device {
  userAgent: string;
  maxTouchPoints: number;
  standalone: boolean;
}

/** No iPhone e no iPad só dá para instalar pelo menu, então o app precisa orientar. */
export function needsInstallGuide({ userAgent, maxTouchPoints, standalone }: Device): boolean {
  // O iPad se apresenta como Mac, mas tem tela de toque.
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return ios && !standalone;
}

export function readDevice(): Device {
  return {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone:
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && navigator.standalone === true),
  };
}

const KEY = 'install-guide-dismissed';

// O armazenamento pode estar bloqueado. Nesse caso a orientação só reaparece na próxima abertura.
export function wasDismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function dismiss(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Sem armazenamento, não há o que lembrar.
  }
}
