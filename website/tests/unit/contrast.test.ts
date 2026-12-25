import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/app/globals.css', 'utf8');
const block = (selector: string): Record<string, string> => {
  const body = css.slice(css.indexOf(`${selector} {`)).split('}')[0]!;
  return Object.fromEntries([...body.matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
};
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string): number => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x! + 0.05) / (y! + 0.05); };
const pairs = [
  ...['ink', 'ink-muted', 'aubergine', 'ok', 'warn', 'bad'].flatMap((t) => [[t, 'bg'], [t, 'surface']]),
  ['on-aubergine', 'aubergine'], ['on-line', 'mango'], ['on-line', 'sky'], ['on-line', 'pistachio'],
] as [string, string][];

describe.each([['day', ':root'], ['night', "[data-theme='dark']"]])('%s contrast', (_, selector) => {
  const t = block(selector);
  it.each(pairs)('%s on %s meets AA', (text, field) => { expect(ratio(t[text]!, t[field]!)).toBeGreaterThanOrEqual(4.5); });
});
