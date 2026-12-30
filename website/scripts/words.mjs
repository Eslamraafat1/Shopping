// Lists every fixed text on the website, so the studio in the control room can find the one that was clicked.
//   npm run words            writes src/content/words.json
//   npm run words -- --check fails when the file is behind the code
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const out = 'src/content/words.json', roots = ['src/app/[locale]/(site)', 'src/components/site', 'src/components/pages', 'src/components/home', 'src/components/scenes', 'src/components/worlds', 'src/content', 'src/config/nav.ts', 'src/config/brand.ts', 'src/components/ui/lost.tsx'];
const files = (p) => (statSync(p).isDirectory() ? readdirSync(p).sort().flatMap((n) => files(join(p, n))) : /\.tsx?$/.test(p) ? [p] : []);
const names = Object.fromEntries([.../name: \{ ar: '([^']+)', en: '([^']+)'/.exec(readFileSync('src/config/brand.ts', 'utf8')).slice(1)].map((v, i) => [['brand.name.ar', 'brand.name.en'][i], v]));
/** The value of a text that never changes. Templates count only when all they insert is our own name. */
const fixed = (n) => {
  if (!n) return null;
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isAsExpression(n) || ts.isParenthesizedExpression(n)) return fixed(n.expression);
  if (ts.isPropertyAccessExpression(n)) return names[n.getText()] ?? null;
  if (ts.isTemplateExpression(n)) { let s = n.head.text; for (const x of n.templateSpans) { const v = names[x.expression.getText()]; if (!v) return null; s += v + x.literal.text; } return s; }
  return null;
};
const arabic = /[\u0600-\u06ff]/, latin = /[A-Za-z]/, found = new Map();
const add = (ar, en) => { if (ar && en && arabic.test(ar) && latin.test(en) && !arabic.test(en)) found.set(`${ar}|${en}`, [ar, en]); };
const look = (n) => {
  if (ts.isCallExpression(n) && n.arguments.length === 2) add(fixed(n.arguments[0]), fixed(n.arguments[1]));
  else if (ts.isArrayLiteralExpression(n)) n.elements.forEach((e, i) => { if (i) add(fixed(n.elements[i - 1]), fixed(e)); });
  else if (ts.isObjectLiteralExpression(n)) {
    const get = (o, k) => o.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === k)?.initializer, ar = get(n, 'ar'), en = get(n, 'en');
    if (ar && en) { add(fixed(ar), fixed(en)); if (ts.isObjectLiteralExpression(ar) && ts.isObjectLiteralExpression(en)) for (const k of ['title', 'description']) add(fixed(get(ar, k)), fixed(get(en, k))); }
  }
  // The questions keep four texts in a row: question, question, answer, answer.
  if (ts.isArrayLiteralExpression(n) && n.elements.length === 5) add(fixed(n.elements[3]), fixed(n.elements[4]));
  ts.forEachChild(n, look);
};
for (const f of roots.flatMap(files)) look(ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
const pics = readdirSync('src/images').filter((n) => n.endsWith('.ts')).map((n) => { const s = readFileSync(join('src/images', n), 'utf8'), name = /["']?name["']?:\s*["']([^"']+)/.exec(s)?.[1]; if (!name) return null; const g = (k) => Number(new RegExp(`["']?${k}["']?:\\s*(\\d+)`).exec(s)?.[1] ?? 0); return { name, w: g('width'), h: g('height'), small: Number(/widths["']?:\s*\[\s*(\d+)/.exec(s)?.[1] ?? 0) }; }).filter(Boolean);
const dir = 'src/content/blog', articles = Object.fromEntries([...new Set(readdirSync(dir).filter((n) => n.endsWith('.mdx')).map((n) => n.split('.')[0]))].map((s) => [s, ['ar', 'en'].map((l) => readFileSync(join(dir, `${s}.${l}.mdx`), 'utf8').replaceAll('\r', '').trim())]));
const text = `${JSON.stringify({ words: [...found.values()], pics, articles })}\n`;
if (process.argv.includes('--check')) { if (readFileSync(out, 'utf8').replaceAll('\r', '') !== text) { console.error('words.json is behind the code. Run: npm run words'); process.exit(1); } console.log('words.json is up to date.'); } else { writeFileSync(out, text); console.log(`${found.size} texts, ${pics.length} pictures, ${Object.keys(articles).length} articles, ${(text.length / 1024).toFixed(0)} KB`); }
