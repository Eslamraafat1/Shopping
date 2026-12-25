import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
const arabic = /[\u0600-\u06FF]/, str = String.raw`(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")`;
/** The compiler already refuses a missing half; this catches halves that were swapped or left in the wrong language. */
describe('Arabic and English pairs', () => {
  it('has Arabic first and English second everywhere', () => {
    const wrong: string[] = [];
    for (const f of files('src')) for (const m of readFileSync(f, 'utf8').matchAll(new RegExp(String.raw`\bt\(\s*${str}\s*,\s*${str}\s*\)`, 'g'))) {
      const ar = m[1] ?? m[2] ?? '', en = m[3] ?? m[4] ?? '';
      if (arabic.test(en) || (/[a-z]{4,}/i.test(en) && !arabic.test(ar) && ar !== en) || !ar.trim() !== !en.trim()) wrong.push(`${f}: ${ar} | ${en}`);
    }
    expect(wrong).toEqual([]);
  });
});
