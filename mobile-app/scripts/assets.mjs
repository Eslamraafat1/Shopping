/** Every icon and the splash, drawn from the one logo. Run: npm run assets */
import { readFileSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

const body = /LOGO_BODY = '([^']+)'/.exec(readFileSync(new URL('../src/ui/logo.tsx', import.meta.url), 'utf8'))[1];
const out = (f) => new URL(`../assets/${f}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
mkdirSync(out(''), { recursive: true });
/** The mark is 58 by 51.5 of its 64 box; `share` is how much of the canvas its width takes. It is centred by what is drawn. */
const mark = (size, share, { line, dot, field }) => {
  const s = (size * share) / 58, x = size / 2 - 32 * s, y = size / 2 - 34.75 * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${field ? `<rect width="100%" height="100%" fill="${field}"/>` : ''}<g transform="translate(${x} ${y}) scale(${s})" fill="none"><path d="${body}" stroke="${line}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>${dot ? `<circle cx="32" cy="54" r="6.5" fill="${dot}"/>` : ''}</g></svg>`;
};
const save = async (file, svg, solid) => { let p = sharp(Buffer.from(svg)); if (solid) p = p.removeAlpha(); await p.png({ compressionLevel: 9 }).toFile(out(file)); console.log(file); };

const plum = '#6a1b52', white = '#ffffff', mango = '#ffa91f';
await save('icon.png', mark(1024, 0.62, { line: white, dot: mango, field: plum }), true);
await save('icon-dark.png', mark(1024, 0.62, { line: '#efa3d2', dot: '#ffb945' }));
await save('icon-tinted.png', mark(1024, 0.62, { line: white, dot: '#b8b8b8', field: '#000000' }), true);
await save('../store/graphics/play-icon.png', mark(512, 0.62, { line: white, dot: mango, field: plum }), true);
// Android cuts the outer third away and may cut a circle of 66 out of 108.
await save('adaptive-front.png', mark(1024, 0.42, { line: white, dot: mango }));
await save('adaptive-mono.png', mark(1024, 0.42, { line: white, dot: white }));
await save('notification.png', mark(96, 0.86, { line: white, dot: white }));
await save('favicon.png', mark(64, 0.92, { line: plum, dot: mango }));
// The splash keeps the 64 box, so the dot in src/ui/splash.tsx lands where the letter expects it.
await save('splash.png', `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 64 64" fill="none"><path d="${body}" stroke="${white}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
