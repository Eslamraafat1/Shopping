import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('serves the map worker of the installed map library', () => {
  const clean = (f: string) => readFileSync(f, 'utf8').replace(/\/\/# sourceMappingURL.*\s*$/, '').trim();
  expect(clean('public/vendor/map-worker.mjs') === clean('node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs')).toBe(true);
});
