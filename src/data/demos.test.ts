import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalog } from './catalog.ts';
import { demos, demoSources } from './demos.ts';

const folder = new URL('../../public/demos/', import.meta.url);
const files = readdirSync(folder);

/** Largura e altura de um WebP com perdas, lidas do cabeçalho. */
function webpSize(file: string) {
  const bytes = readFileSync(new URL(file, folder));
  expect(bytes.toString('latin1', 12, 16)).toBe('VP8 ');
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
}

describe('demonstrações', () => {
  it('pertencem a exercícios do catálogo', () => {
    expect([...demos.keys()].filter((id) => !catalog.get(id))).toEqual([]);
  });

  it('faltam só nos exercícios sem ilustração livre conhecida', () => {
    const missing = catalog.exercises.filter((exercise) => !demos.has(exercise.id)).map((exercise) => exercise.id);
    expect(missing.sort()).toEqual(['chest-to-bar', 'elevated-row', 'ring-push-up']);
  });

  it('usam arquivos que existem, e nenhum arquivo sobra', () => {
    const used = new Set([...demos.values()].flatMap(({ drawing, motion }) => [`${drawing}.svg`, ...(motion ? [`${motion.file}.webp`] : [])]));
    expect([...used].sort()).toEqual(files.sort());
  });

  it('têm na tira o número de quadros declarado', () => {
    for (const { motion } of demos.values()) {
      if (motion) expect([motion.file, webpSize(`${motion.file}.webp`)]).toEqual([motion.file, { width: 560, height: 350 * motion.frames }]);
    }
  });

  it('cabem no orçamento de download para uso offline', () => {
    const total = files.reduce((sum, file) => sum + statSync(new URL(file, folder)).size, 0);
    expect(total).toBeLessThan(2_000_000);
  });

  it('têm os créditos também no repositório', () => {
    const file = new URL('../../CREDITS.md', import.meta.url);
    expect(existsSync(file)).toBe(true);
    const text = readFileSync(file, 'utf8');
    for (const source of Object.values(demoSources)) {
      for (const detail of [source.url, source.license, source.author]) expect(text).toContain(detail);
    }
  });
});
