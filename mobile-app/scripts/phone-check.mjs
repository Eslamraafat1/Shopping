// Opens the installed Android app on an emulator or a connected phone, signs in with the demo accounts and photographs every tab.
//   node scripts/phone-check.mjs <package> <folder for pictures> [commuter|company|point]      needs adb; clears the app's own data between accounts
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [pkg, out, only] = process.argv.slice(2);
if (!pkg || !out) { console.error('Usage: node scripts/phone-check.mjs <package> <folder>'); process.exit(1); }
mkdirSync(out, { recursive: true });
const adb = (...a) => spawnSync('adb', a, { maxBuffer: 64 << 20, timeout: 60_000 }), text = (...a) => String(adb(...a).stdout ?? ''), wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const say = (m) => { console.log(m); appendFileSync(join(out, 'log.txt'), `${m}\n`); };
let n = 0, bad = 0;
const shot = (name) => writeFileSync(join(out, `${String(++n).padStart(2, '0')}-${name}.png`), adb('exec-out', 'screencap', '-p').stdout);
const plain = (s) => s.replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&amp;/g, '&');
function nodes() {
  adb('shell', 'rm', '-f', '/sdcard/u.xml'); adb('shell', 'uiautomator', 'dump', '/sdcard/u.xml');
  return [...text('exec-out', 'cat', '/sdcard/u.xml').matchAll(/<node [^>]*>/g)].map(([x]) => {
    const get = (k) => plain(x.match(new RegExp(` ${k}="([^"]*)"`))?.[1] ?? ''), b = get('bounds').match(/\d+/g)?.map(Number) ?? [0, 0, 0, 0];
    return { text: get('text'), desc: get('content-desc'), kind: get('class'), x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 };
  });
}
async function find(want, seconds = 40) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(1)) { const seen = nodes(), later = seen.some((v) => /Launcher|System UI/.test(v.text)) && seen.find((v) => v.text === 'Wait'); if (later) adb('shell', 'input', 'tap', String(Math.round(later.x)), String(Math.round(later.y))); const f = seen.find((v) => (typeof want === 'function' ? want(v) : v.text === want || v.desc === want || v.desc.startsWith(`${want}.`))); if (f) return f; }
  return null;
}
async function tap(want, seconds) {
  const f = await find(want, seconds); if (!f) throw new Error(`not on the screen: ${want}`);
  adb('shell', 'input', 'tap', String(Math.round(f.x)), String(Math.round(f.y))); await wait(1.5);
}
const alive = () => text('shell', 'pidof', pkg).trim() !== '';
async function step(name, run) {
  try { await run(); if (!alive()) throw new Error('the app closed'); shot(name); say(`ok    ${name}`); return true; }
  catch (e) { bad++; shot(`FAILED-${name}`); writeFileSync(join(out, `FAILED-${name}.log`), text('logcat', '-d', '-b', 'main,system,crash,events', '-v', 'time')); say(`FAIL  ${name}: ${e.message}`); say(`      process: ${text('shell', 'pidof', pkg).trim() || 'none'}`); say(`      seen: ${nodes().map((v) => v.text || v.desc).filter(Boolean).slice(0, 25).join(' | ')}`); return false; }
}
const open = () => adb('shell', 'monkey', '-p', pkg, '-c', 'android.intent.category.LAUNCHER', '1');
async function type(label, value) { await tap((v) => v.kind.includes('EditText') && (v.desc.startsWith(label) || v.text.startsWith(label))); adb('shell', 'input', 'text', value); await wait(1); }

const accounts = [
  ['commuter', ['النهارده', 'مشاويري', 'أسبوعي', 'فلوسي', 'أكتر']],
  ['company', ['دلوقتي', 'الشحنات', 'شبكتي', 'المحفظة', 'أكتر']],
  ['point', ['الكاونتر', 'الرف', 'الكاش', 'أكتر']],
].filter(([who]) => !only || who === only);
if (!accounts.length) { console.error(`No such account: ${only}`); process.exit(1); }
for (const [who, tabs] of accounts) {
  // Stop it first: clearing the data of a running app also kills the copy that is opened right after.
  adb('shell', 'am', 'force-stop', pkg); adb('shell', 'pm', 'clear', pkg); await wait(2); adb('logcat', '-c'); open(); const from = Date.now();
  if (!(await step(`${who}-first-open`, async () => { if (!(await find('عدّي', 90))) throw new Error('the first screen did not appear'); say(`      first screen after ${((Date.now() - from) / 1000).toFixed(1)}s`); }))) continue;
  if (who === 'commuter') for (const k of [2, 3]) await step(`onboarding-${k}`, () => tap('اللي بعده'));
  await step(`${who}-welcome`, async () => { await tap('عدّي'); if (!(await find('عندي حساب'))) throw new Error('no welcome'); });
  if (!(await step(`${who}-signed-in`, async () => {
    await tap('عندي حساب'); await type('الإيميل', `${who}@demo.belmarra.test`); await type('كلمة السر', 'belmarra-demo-2026');
    adb('shell', 'input', 'keyevent', '66'); if (!(await find(tabs[1], 45))) throw new Error('home did not appear'); await wait(5);
  }))) continue;
  for (const [i, tab] of tabs.entries()) await step(`${who}-tab-${i + 1}`, async () => { await tap(tab); await wait(4); if (nodes().some((v) => v.text.includes('حاجة وقعت منّنا'))) throw new Error('the error screen'); });
}
await step('reopen-signed-in', async () => { adb('shell', 'am', 'force-stop', pkg); open(); if (!(await find(accounts.at(-1)[1][1], 45))) throw new Error('did not stay signed in'); await wait(3); });
await step('reopen-without-signal', async () => { adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable'); await wait(3); adb('shell', 'am', 'force-stop', pkg); open(); await wait(15); });
adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'disable');
const lines = text('logcat', '-d', '-b', 'crash,main', '-v', 'brief').split('\n'), errors = lines.filter((x) => /FATAL EXCEPTION|Fatal signal|ReactNativeJS.*error|^E\/ReactNative/i.test(x));
writeFileSync(join(out, 'logcat.txt'), lines.filter((x) => /ReactNative|AndroidRuntime|FATAL|DEBUG|belmarra/i.test(x)).slice(-600).join('\n'));
say(`errors in the log: ${errors.length}`); for (const x of errors.slice(0, 12)) say(`      ${x.slice(0, 300)}`);
say(bad ? `${bad} steps failed` : 'every step passed'); process.exit(bad ? 1 : 0);
