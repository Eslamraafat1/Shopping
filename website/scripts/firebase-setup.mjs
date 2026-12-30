// Sets the whole Firebase project up from one double click (Firebase.cmd in the project's folder).
// The owner signs in to Google in their own browser and presses "Generate new private key" there; everything between and after is done here.
// Nothing secret is printed, and both files stay outside the project.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), folder = resolve(process.argv[2] ?? join(root, '../belmarra-release/firebase')), mark = join(folder, 'project.txt'), ask = createInterface({ input: process.stdin, output: process.stdout });
const say = (m) => console.log(`\n==> ${m}`), stop = (m) => { console.error(`\nXX  ${m}`); process.exit(1); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const id = /bundleId:\s*'([^']+)'/.exec(readFileSync(join(root, 'website/src/config/brand.ts'), 'utf8'))?.[1] ?? stop('brand.ts has no bundleId.');
/** One pinned release of Google's own tool. Arguments are ours, never typed text, so the shell on Windows has nothing to misread. */
const tool = (args, show = false) => spawnSync('npx', ['--yes', 'firebase-tools@15', ...args], { cwd: folder, encoding: 'utf8', shell: process.platform === 'win32', stdio: show ? 'inherit' : ['inherit', 'pipe', 'pipe'] });
const read = (args) => { const r = tool([...args, '--json']); try { const j = JSON.parse(r.stdout.slice(r.stdout.indexOf('{'))); return j.status === 'success' ? { ok: j.result } : { error: j.error ?? 'unknown' }; } catch { return { error: (r.stderr || r.stdout || 'no answer').trim().slice(-400) }; } };
const open = (url) => { if (process.platform === 'win32') spawnSync('rundll32', ['url.dll,FileProtocolHandler', url]); console.log(`    ${url}`); };
mkdirSync(folder, { recursive: true });

say('1 of 5: your Google account. A browser page opens: choose the account and press Allow.');
if (tool(['login'], true).status !== 0) stop('Google sign-in did not finish. Double-click Firebase.cmd to try again.');

say('2 of 5: the Firebase project');
let project = existsSync(mark) ? readFileSync(mark, 'utf8').trim() : '';
if (!project) {
  const wanted = `belmarra-${Math.random().toString(36).slice(2, 8)}`, made = read(['projects:create', wanted, '--display-name', 'Belmarra']);
  if (made.error) { console.log(`    Google said: ${made.error}`); console.log('    A new Google account must first accept the Firebase terms. Press "Create a project" in the page that opens, name it Belmarra, and leave Analytics off.'); open('https://console.firebase.google.com/'); project = (await ask.question('    Then type the project ID shown under its name, and press Enter: ')).trim(); if (!/^[a-z][a-z0-9-]{4,29}$/.test(project)) stop('That is not a project ID.'); } else project = wanted;
  writeFileSync(mark, project);
}
console.log(`ok  ${project}`);

say('3 of 5: the two Android apps');
const list = () => { const r = read(['apps:list', 'ANDROID', '--project', project]); return r.error ? stop(`Could not read the apps: ${r.error}`) : r.ok; };
let apps = list();
for (const [name, title] of [[id, 'Belmarra'], [`${id}.dev`, 'BelmarraTest']]) if (!apps.some((a) => a.packageName === name || a.namespace === name)) { const r = read(['apps:create', 'ANDROID', title, '--package-name', name, '--project', project]); if (r.error) stop(`Could not add ${name}: ${r.error}`); }
apps = list();
const file = join(folder, 'google-services.json'), config = read(['apps:sdkconfig', 'ANDROID', apps[0]?.appId ?? stop('No app was made.'), '--project', project]);
if (config.error) stop(`Could not fetch google-services.json: ${config.error}`);
writeFileSync(file, config.ok.fileContents ?? stop('google-services.json came back empty.'));
console.log('ok  google-services.json');

say('4 of 5: the key. In the page that opens press "Generate new private key", then "Generate key".');
const isKey = (p) => { try { const j = JSON.parse(readFileSync(p, 'utf8')); return j.type === 'service_account' && j.project_id === project; } catch { return false; } }, jsons = (d) => (existsSync(d) ? readdirSync(d).filter((n) => n.endsWith('.json')).map((n) => join(d, n)) : []);
if (!jsons(folder).some(isKey)) {
  open(`https://console.firebase.google.com/project/${project}/settings/serviceaccounts/adminsdk`);
  const from = join(homedir(), 'Downloads'), start = Date.now(); let key;
  console.log(`    Waiting for the file in ${from}`);
  while (!key && Date.now() - start < 15 * 60_000) { await wait(2000); key = jsons(from).find((p) => statSync(p).size < 20_000 && isKey(p)); }
  if (!key) key = (await ask.question('    It was not found there. Drag the file onto this window and press Enter: ')).trim().replace(/^"|"$/g, '');
  if (!isKey(key)) stop('That is not the key of this project.');
  // The copy in Downloads is the same secret, so it does not stay there.
  copyFileSync(key, join(folder, 'service-account.json')); if (isKey(join(folder, 'service-account.json'))) rmSync(key);
}
console.log('ok  the key is in the private folder');

say('5 of 5: checking with Google, and putting everything in place');
ask.close();
const done = spawnSync(process.execPath, [join(root, 'website/scripts/firebase.mjs'), folder, '--apply'], { stdio: 'inherit' });
if (done.status !== 0) stop('The project is ready, but the last step did not finish. Double-click Firebase.cmd again: it carries on from here.');
say('Done. Tell Claude: "Firebase is ready". The app is then built again with notices.');
