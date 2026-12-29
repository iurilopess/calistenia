import { expect, it } from 'vitest';
import { needsInstallGuide } from './install.ts';

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/27.0 Mobile/15E148 Safari/604.1';
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/27.0 Safari/605.1.15';
const android = 'Mozilla/5.0 (Linux; Android 16) Chrome/143.0.0.0 Mobile Safari/537.36';

it.each([
  ['iPhone no Safari', iphone, 5, false, true],
  ['iPhone já instalado', iphone, 5, true, false],
  ['iPad', mac, 5, false, true],
  ['Mac', mac, 0, false, false],
  ['Android', android, 5, false, false],
])('%s', (_, userAgent, maxTouchPoints, standalone, expected) => {
  expect(needsInstallGuide({ userAgent, maxTouchPoints, standalone })).toBe(expected);
});
