// Fails when a prerendered marketing page asks the browser for more JavaScript than the budget allows before anyone scrolls.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 200 * 1024, root = '.next/server/app', pages = [], size = new Map();
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/^.*[\\/](ar|en)([\\/].*)?\.html$/.test(p)) pages.push(p); } };
walk(root);
// Vercel moves the finished pages before this runs. The limit is checked in every other build.
if (!pages.length && process.env.VERCEL) { console.log('Page weight is not measured on Vercel.'); process.exit(0); }
if (!pages.length) throw new Error('No prerendered pages found. Run `npm run build` first.');
const weigh = (src) => { if (!size.has(src)) size.set(src, gzipSync(readFileSync(join('.next', src.replace('/_next/', '')))).length); return size.get(src); };
const rows = pages.map((p) => { const html = readFileSync(p, 'utf8'), src = new Set([...html.matchAll(/<script[^>]*\ssrc="(\/_next\/[^"?]+\.js)[^"]*"([^>]*)>/g)].filter((m) => !/nomodule/i.test(m[0])).map((m) => m[1])); return { page: p.slice(root.length + 1).replaceAll('\\', '/'), kb: [...src].reduce((s, x) => s + weigh(x), 0) }; }).sort((a, b) => b.kb - a.kb);
for (const r of rows.slice(0, process.argv.includes('--all') ? rows.length : 12)) console.log(`${(r.kb / 1024).toFixed(1).padStart(7)} KB  ${r.page}`);
const over = rows.filter((r) => r.kb > LIMIT);
if (over.length) { console.error(`${over.length} pages are over ${LIMIT / 1024} KB of gzipped JavaScript.`); process.exit(1); }
console.log(`All ${rows.length} prerendered pages are within ${LIMIT / 1024} KB.`);
