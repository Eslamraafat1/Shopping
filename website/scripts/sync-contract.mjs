/**
 * Copies what the app shares with the website: the API contract, the brand, the words, the
 * formatting rules, the colour tokens and the icon drawings. `--check` changes nothing and exits 1 on a difference.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const website = resolve(dirname(fileURLToPath(import.meta.url)), '..'), app = resolve(website, '../mobile-app/src');
const check = process.argv.includes('--check');
const banner = (from) => `// Copied from website/${from} by website/scripts/sync-contract.mjs. Edit it there.\n`;
const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

/** @type {Map<string, string>} app path → content */
const wanted = new Map();
const mirror = (from, to = from.replace(/^src\//, '')) => wanted.set(to, banner(from) + read(join(website, from)));
for (const f of readdirSync(join(website, 'src/contract')).filter((x) => x.endsWith('.ts'))) mirror(`src/contract/${f}`);
for (const f of ['src/config/brand.ts', 'src/lib/labels.ts', 'src/lib/format.ts', 'src/engines/phone.ts', 'src/engines/network-order.ts']) mirror(f);
wanted.set('config/tokens.ts', tokens());
wanted.set('config/icon-paths.ts', icons());

/** The colours live in globals.css once; the app gets the same values for both themes. */
function tokens() {
  const css = read(join(website, 'src/app/globals.css'));
  const block = (selector) => {
    const start = css.indexOf(`${selector} {`);
    if (start < 0) throw new Error(`globals.css has no ${selector} block`);
    const found = [...css.slice(start, css.indexOf('}', start)).matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\b/gi)];
    return Object.fromEntries(found.map(([, name, value]) => [name.replace(/-(\w)/g, (_, c) => c.toUpperCase()), value.toLowerCase()]));
  };
  const light = block(':root'), dark = block("[data-theme='dark']");
  const missing = Object.keys(light).filter((k) => !dark[k]);
  if (missing.length || Object.keys(light).length < 10) throw new Error(`Tokens are incomplete: ${missing.join(', ')}`);
  const body = (o) => Object.entries(o).map(([k, v]) => `    ${k}: '${v}',`).join('\n');
  return `${banner('src/app/globals.css')}export const tokens = {\n  light: {\n${body(light)}\n  },\n  dark: {\n${body(dark)}\n  },\n} as const;\nexport type Tokens = { readonly [K in keyof typeof tokens.light]: string };\n`;
}

/** The icon drawings, without the website's own component around them. */
function icons() {
  const from = 'src/components/ui/icon.tsx', table = /const icons = (\{[\s\S]*?\n\}) as const/.exec(read(join(website, from)))?.[1], turned = /const mirrored: readonly string\[\] = (\[.*?\]);/.exec(read(join(website, from)))?.[1];
  if (!table || !turned) throw new Error(`${from} has changed shape; update sync-contract.mjs`);
  return `${banner(from)}/** Path, then the place of the one filled dot. 24 px grid. */\nexport const iconPaths = ${table} as const satisfies Record<string, readonly [string, number, number]>;\n/** These point somewhere, so they turn around in Arabic. */\nexport const mirrored: readonly string[] = ${turned};\n`;
}

const stale = [...wanted].filter(([to, text]) => !existsSync(join(app, to)) || read(join(app, to)) !== text).map(([to]) => to);
const folder = join(app, 'contract');
const extra = existsSync(folder) ? readdirSync(folder).filter((f) => !wanted.has(`contract/${f}`)) : [];
if (check) {
  if (stale.length || extra.length) {
    console.error(`The app's copy differs from the website:\n${[...stale, ...extra.map((f) => `contract/${f} (not on the website)`)].map((f) => `  ${f}`).join('\n')}\nRun: node scripts/sync-contract.mjs (in website)`);
    process.exit(1);
  }
  console.log(`The app matches the website (${wanted.size} files).`);
} else {
  for (const to of stale) { mkdirSync(dirname(join(app, to)), { recursive: true }); writeFileSync(join(app, to), wanted.get(to)); }
  for (const f of extra) rmSync(join(folder, f));
  console.log(stale.length + extra.length ? `Updated ${[...stale, ...extra].join(', ')} in ${relative(process.cwd(), app) || app}` : 'Already up to date.');
}
