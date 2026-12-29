import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { extendRest, formatClock, pauseRest, remainingMs, resumeRest, shouldRing, startRest, type Rest } from './timer.ts';

const start = (seconds: number, now = 0) => startRest(seconds, now) as Rest;

describe('descanso', () => {
  it('não começa quando o treino não prevê descanso', () => expect(startRest(0, 0)).toBeNull());

  it('continua certo depois de um tempo com o app fora da tela', () => {
    const rest = start(90, 1000);
    expect(remainingMs(rest, 61_000)).toBe(30_000);
    expect(remainingMs(rest, 500_000)).toBe(0);
  });

  it('pausado não anda, e ao continuar retoma de onde parou', () => {
    const paused = pauseRest(start(60), 20_000);
    expect(remainingMs(paused, 999_000)).toBe(40_000);
    expect(remainingMs(resumeRest(paused, 100_000), 110_000)).toBe(30_000);
  });

  it('soma 15 segundos rodando, pausado e depois do fim', () => {
    expect(remainingMs(extendRest(start(60), 10_000), 10_000)).toBe(65_000);
    expect(extendRest({ status: 'paused', remainingMs: 5000 }, 0)).toEqual({ status: 'paused', remainingMs: 20_000 });
    expect(remainingMs(extendRest(start(60), 90_000), 90_000)).toBe(15_000);
  });

  it('pausar e continuar em qualquer momento não cria nem perde tempo', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 600 }), fc.array(fc.tuple(fc.nat(20_000), fc.nat(20_000)), { maxLength: 10 }), (seconds, steps) => {
        let now = 0;
        let ran = 0;
        let rest = start(seconds);
        for (const [run, wait] of steps) {
          now += run;
          ran += run;
          rest = pauseRest(rest, now);
          now += wait;
          rest = resumeRest(rest, now);
        }
        expect(remainingMs(rest, now)).toBe(Math.max(0, seconds * 1000 - ran));
      }),
    );
  });
});

describe('som do fim', () => {
  const rest = start(60);
  it.each([
    ['antes do fim', 59_000, 59_900, false],
    ['ao cruzar o fim', 59_900, 60_100, true],
    ['depois de já ter tocado', 60_100, 60_300, false],
    ['ao voltar muito depois', 30_000, 200_000, false],
  ])('%s', (_, before, now, expected) => expect(shouldRing(rest, before, now)).toBe(expected));
  it('nunca toca pausado', () => expect(shouldRing(pauseRest(rest, 0), 0, 60_100)).toBe(false));
});

it.each([[0, '0:00'], [1, '0:01'], [59_001, '1:00'], [65_000, '1:05'], [600_000, '10:00']])('%i ms vira %s', (ms, text) =>
  expect(formatClock(ms)).toBe(text),
);
