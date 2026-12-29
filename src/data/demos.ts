export interface DemoSource {
  title: string;
  author: string;
  url: string;
  license: string;
  licenseUrl: string;
  /** O que mudou em relação ao original. A CC BY e a CC BY-SA exigem dizer. */
  changes: string;
}

export const demoSources = {
  manequim: {
    title: 'Workout Motion GIFs',
    author: 'RomashkaHEHE, com modelos do MakeHuman (MPFB2)',
    url: 'https://github.com/RomashkaHEHE/workout-motion-gifs',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br',
    changes: 'Usamos só as figuras lisas. Quadros reduzidos em tamanho e número, com o fundo clareado. Na barra negativa, só a parte da descida.',
  },
  flatreps: {
    title: 'Flatreps',
    author: 'Exercise illustrations: Flatreps',
    url: 'https://flatreps.plainback.workers.dev',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/deed.pt-br',
    changes: 'As posições de início e fim foram recortadas, redimensionadas e unidas em uma animação.',
  },
  desenho: {
    title: 'Open Exercise Art',
    author: 'Alex Mollard',
    url: 'https://github.com/AlexMollard/Open-Exercise-Art',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br',
    changes: 'O traço foi engrossado, a cor acompanha o tema do app e os arquivos foram renomeados. Os desenhos adaptados continuam na mesma licença.',
  },
} satisfies Record<string, DemoSource>;

export type SourceId = keyof typeof demoSources;

export interface Motion {
  /** Nome em public/demos, sem extensão: uma tira vertical de quadros 560×350. */
  file: string;
  source: Exclude<SourceId, 'desenho'>;
  frames: number;
  seconds: number;
}

export interface Demo {
  motion?: Motion;
  /** Desenho em public/demos, sem extensão. */
  drawing: string;
  note?: string;
}

const model = (file: string, frames: number, seconds: number): Motion => ({ file, source: 'manequim', frames, seconds });
/** Alterna as posições de início e fim. */
const pair = (file: string): Motion => ({ file, source: 'flatreps', frames: 2, seconds: 2.6 });

const show = (id: string, motion?: Motion, more?: Partial<Demo>): [string, Demo] => [id, { drawing: id, ...(motion && { motion }), ...more }];

/**
 * Só entra aqui a ilustração do exercício exato. Um movimento parecido ensinaria errado.
 * Sem ilustração livre: ring-push-up, elevated-row e chest-to-bar.
 */
export const demos: ReadonlyMap<string, Demo> = new Map([
  show('wall-push-up', model('wall-push-up', 20, 2)),
  show('knee-push-up', model('knee-push-up', 20, 2.1)),
  show('push-up', model('push-up', 20, 2)),
  show('diamond-push-up', pair('diamond-push-up')),
  show('archer-push-up'),
  show('pike-push-up'),
  show('elevated-pike-push-up'),
  show('negative-dip', pair('bar-dip'), { drawing: 'bar-dip', note: 'Faça só a descida, devagar. Volte ao alto com a ajuda dos pés.' }),
  show('bar-dip', pair('bar-dip')),
  show('ring-dip'),

  show('dead-hang', model('dead-hang', 8, 3.5)),
  show('scapular-pull-up', model('scapular-pull-up', 20, 2)),
  show('inverted-row', pair('inverted-row')),
  show('negative-pull-up', model('negative-pull-up', 20, 4), { note: 'Faça só a descida, devagar. Volte ao alto com a ajuda dos pés.' }),
  show('chin-up', model('chin-up', 20, 2.6)),
  show('pull-up', model('pull-up', 20, 2.6)),
  show('archer-pull-up'),

  show('squat', model('squat', 20, 2.6)),
  show('wall-sit', model('wall-sit', 8, 3.5)),
  show('glute-bridge', model('glute-bridge', 20, 2.2)),
  show('single-leg-glute-bridge', pair('single-leg-glute-bridge')),
  show('reverse-lunge', model('reverse-lunge', 24, 4.8)),
  show('bulgarian-split-squat'),
  show('cossack-squat'),
  show('pistol-squat', pair('pistol-squat')),
  show('single-leg-calf-raise'),

  show('plank', model('plank', 8, 3.5)),
  show('dead-bug', model('dead-bug', 24, 5)),
  show('side-plank', model('side-plank', 8, 3.5)),
  show('hollow-hold', pair('hollow-hold')),
  show('hanging-knee-raise', pair('hanging-knee-raise')),
  show('hanging-leg-raise', pair('hanging-leg-raise')),
  show('toes-to-bar', pair('toes-to-bar')),

  show('ring-support'),
  show('crow-pose', pair('crow-pose')),
  show('wall-handstand'),
  show('handstand'),
  show('tuck-l-sit'),
  show('l-sit', pair('l-sit')),
  show('tuck-planche'),
  show('tuck-front-lever'),
  show('advanced-tuck-front-lever'),
  show('bar-muscle-up', undefined, { note: 'O desenho mostra a posição final, com os braços estendidos acima da barra.' }),
  show('ring-muscle-up', undefined, { note: 'O desenho mostra a posição final, com os braços estendidos acima das argolas.' }),
]);
