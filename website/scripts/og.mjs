// Makes the share pictures and every icon. Chrome draws the text, so Arabic letters join as they should.
// npm run og   (needs Chrome, and the internet once for the fonts)
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { brand } from '../src/config/brand.ts';

const ink = '#2b0f25', c = { mango: '#ffa91f', sky: '#1fa9d6', green: '#a4cf3f', pink: '#f0a4d3', white: '#eff3f1', plum: '#6a1b52' };
const mark = (line, dot) => `<path d="M8 14v9c0 9.4 5.6 15 15 15h18c9.4 0 15-5.6 15-15v-9" fill="none" stroke="${line}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="54" r="6.5" fill="${dot}"/>`;
const pages = {
  home: ['إنت رايح رايح.\nخد دي بالمرّة.', "You're going anyway.\nTake this along.", c.mango, 'hero-day'],
  'how-it-works': ['طرد واحد.\nتلات عيون شايفينه.', 'One parcel.\nThree pairs of eyes.', c.sky, 'step-carry'],
  commuters: ['نفس المشوار.\nبس بيدفعلك.', 'Same trip.\nNow it pays you.', c.mango, 'student'],
  earnings: ['احسب مشوارك.\nسطر سطر.', 'Work out your trip.\nLine by line.', c.green, 'read-cash'],
  brands: ['شبكة شحن\nباسمك.', 'Your own\nshipping network.', c.sky, 'shop-owner'],
  enterprise: ['عشرة آلاف طرد.\nوكل واحد معروف.', 'Ten thousand parcels.\nEach one accounted for.', c.plum, 'warehouse'],
  'shipping-companies': ['أسطولك مليان؟\nالخط فيه أماكن.', 'Fleet full?\nThe line has seats.', c.green, 'courier'],
  'same-day': ['النهارده\nيعني النهارده.', 'Today\nmeans today.', c.mango, 'read-same-day'],
  trades: ['كل بضاعة\nولها تغليفتها.', 'Every product\nhas its own packing.', c.pink, 'step-seal'],
  lines: ['السكك اللي\nالناس عليها أصلًا.', 'The routes people\nalready ride.', c.sky, 'line-metro'],
  points: ['نتقابل فين؟', 'Where shall\nwe meet?', c.green, 'partner-shop'],
  pricing: ['عدّي الطرد.\nالسعر بيطلع.', 'Through the gate.\nUp comes the fare.', c.mango, 'turnstile'],
  platform: ['اللي بيحصل\nورا الطرد.', 'What happens\nbehind a parcel.', c.plum, 'app-feature'],
  trust: ['الثقة\nخمس بوابات.', 'Trust is\nfive gates.', c.sky, 'read-first-parcel'],
  track: ['الطرد فين\nدلوقتي؟', 'Where is\nit now?', c.mango, 'point-meeting'],
  developers: ['ابعت طلب.\nهيرجع بالميعاد.', 'Send a request.\nGet a time back.', c.green, 'read-network'],
  about: ['المدينة رايحة\nكده كده.', 'The city is\ngoing anyway.', c.mango, 'city-morning'],
  blog: ['الجرنال', 'The Journal', c.sky, 'read-missed'],
  help: ['اسأل.\nالشباك مفتوح.', 'Ask.\nThe window is open.', c.green, 'help-window'],
  contact: ['قول.\nإحنا سامعين.', 'Go on.\nWe are listening.', c.pink, 'help-window'],
  app: ['إيد في الماسكة.\nوإيد في شغلك.', 'One hand on the strap.\nOne on your day.', c.mango, 'app-phone'],
};
const source = await readFile('src/content/blog/index.ts', 'utf8'), fields = [c.mango, c.sky, c.green, c.pink];
[...source.matchAll(/slug: '([^']+)',\s+img: '([^']+)'[\s\S]*?ar: \{\s+title: '((?:[^'\\]|\\.)*)'[\s\S]*?en: \{\s+title: (?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/g)].forEach((m, i) => { pages[`blog-${m[1]}`] = [m[3], m[4] ?? m[5], fields[i % 4], m[2]]; });

const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const picture = async (name) => { const src = await readFile(`src/images/${name}.ts`, 'utf8'), widths = JSON.parse(src.match(/widths:?\s*:?\s*(\[[\d,\s]+\])/)?.[1] ?? src.match(/"widths":\s*(\[[\d,\s]+\])/)[1]), w = widths.find((x) => x >= 900) ?? widths.at(-1); return `data:image/webp;base64,${(await readFile(`public/images/${name}-${w}.webp`)).toString('base64')}`; };
await mkdir('public/og', { recursive: true }); await mkdir('public/icons', { recursive: true });
for (const [name, [ar, en, field, img]] of Object.entries(pages)) for (const l of ['ar', 'en']) {
  const text = l === 'ar' ? ar : en, dark = field === c.plum, fg = dark ? '#fff' : ink, longest = Math.max(...text.split('\n').map((x) => x.length)), size = text.length > 48 ? 58 : longest > 21 ? 62 : longest > 16 ? 72 : 88;
  await p.setContent(`<!doctype html><html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Changa:wght@700;800&display=block"><style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;display:grid;grid-template-columns:1.25fr 1fr;background:${field};color:${fg};font-family:Changa;overflow:hidden}main{padding:52px 56px;display:flex;flex-direction:column;justify-content:space-between}h1{font-size:${size}px;line-height:1.32;font-weight:800;white-space:pre-line;text-wrap:balance}.n{display:flex;align-items:center;gap:16px;font-size:44px;font-weight:700}.n svg{width:64px}img{width:100%;height:630px;object-fit:cover;border-inline-start:12px solid ${ink}}.r{height:18px;border-radius:9px;background:${fg};position:relative}.r i{position:absolute;inset-inline-start:62%;top:-17px;width:52px;height:52px;border-radius:50%;background:${field === c.mango ? '#fff' : c.mango};border:11px solid ${dark ? '#fff' : ink}}</style><main><h1>${text.replace(/&/g, '&amp;')}</h1><div><div class="r" style="margin-bottom:44px"><i></i></div><div class="n"><svg viewBox="0 0 64 64">${mark(fg, dark || field !== c.mango ? c.mango : '#fff')}</svg>${brand.name[l]}</div></div></main><img src="${await picture(img)}"></html>`, { waitUntil: 'networkidle' });
  await p.evaluate(async () => { await document.fonts.ready; const h = document.querySelector('h1'); let s = parseFloat(getComputedStyle(h).fontSize); while (h.offsetHeight > 330 && s > 40) h.style.fontSize = `${(s -= 3)}px`; }); await sharp(await p.screenshot()).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/og/${name}-${l}.jpg`);
}
await b.close();

const svg = (pad, bg, round = 0) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad + 2} ${64 + pad * 2} ${64 + pad * 2}">${bg ? `<rect x="${-pad}" y="${-pad + 2}" width="${64 + pad * 2}" height="${64 + pad * 2}" rx="${round}" fill="${bg}"/>` : ''}${mark(ink, bg === c.mango ? '#fff' : c.mango)}</svg>`);
const png = (s, n) => sharp(s, { density: 600 }).resize(n, n).png().toBuffer();
for (const [name, s, n] of [['icon-192', svg(10, c.mango, 18), 192], ['icon-512', svg(10, c.mango, 18), 512], ['maskable-192', svg(24, c.mango), 192], ['maskable-512', svg(24, c.mango), 512], ['apple-touch-icon', svg(12, c.mango), 180]]) await writeFile(`public/icons/${name}.png`, await png(s, n));
await writeFile('public/icons/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -2 72 72"><rect x="-4" y="-2" width="72" height="72" rx="14" fill="${c.mango}"/><path d="M8 16v9c0 9.4 5.6 15 15 15h18c9.4 0 15-5.6 15-15v-9" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="55" r="8" fill="#fff"/></svg>`);
const small = await readFile('public/icons/icon.svg'), sizes = [16, 32, 48], shots = await Promise.all(sizes.map((n) => png(small, n))), head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length; shots.forEach((s, i) => { const o = 6 + 16 * i; head[o] = sizes[i]; head[o + 1] = sizes[i]; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(s.length, o + 8); head.writeUInt32LE(at, o + 12); at += s.length; });
await writeFile('public/favicon.ico', Buffer.concat([head, ...shots])); console.log(Object.keys(pages).length * 2, 'share pictures and the icons are in public/');
