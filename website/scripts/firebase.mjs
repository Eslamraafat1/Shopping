// Connects the app's notices to a Firebase project, from the two files Firebase gives you.
//   npm run firebase -- <folder>            checks both files and asks Firebase whether it accepts them; changes nothing
//   npm run firebase -- <folder> --apply    then puts the app's file in mobile-app and the key in the Vercel project
//   npm run firebase -- <folder> --send <phone token>     sends one real test notice
// Nothing secret is ever printed.
import { spawnSync } from 'node:child_process';
import { createSign } from 'node:crypto';
import { copyFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2), folder = args.find((a) => !a.startsWith('--')), stop = (m) => { console.error(`\nXX  ${m}`); process.exit(1); }, ok = (m) => console.log(`ok  ${m}`);
if (!folder || !existsSync(folder)) stop('Say which folder holds the two Firebase files: npm run firebase -- D:/path/to/folder');
const id = /bundleId:\s*'([^']+)'/.exec(readFileSync(join(root, 'website/src/config/brand.ts'), 'utf8'))?.[1] ?? stop('brand.ts has no bundleId.');

let app, key, appPath;
for (const name of readdirSync(folder).filter((n) => n.endsWith('.json'))) {
  let j; try { j = JSON.parse(readFileSync(join(folder, name), 'utf8')); } catch { continue; }
  if (j.type === 'service_account') key = j; else if (j.project_info && j.client) { app = j; appPath = join(folder, name); }
}
if (!app) stop('google-services.json is not in the folder. Firebase: Project settings, General, Your apps, google-services.json.');
if (!key) stop('The service account key is not in the folder. Firebase: Project settings, Service accounts, Generate new private key.');
const ids = app.client.map((c) => c.client_info?.android_client_info?.package_name);
for (const want of [id, `${id}.dev`]) { if (!ids.includes(want)) stop(`google-services.json has no Android app called ${want}. Add it in Firebase, then download the file again.`); ok(`the app ${want} is in the file`); }
if (app.project_info.project_id !== key.project_id) stop(`The two files are from different projects: ${app.project_info.project_id} and ${key.project_id}.`);
ok(`both files are from the project ${key.project_id}`);

const part = (x) => Buffer.from(JSON.stringify(x)).toString('base64url'), aud = 'https://oauth2.googleapis.com/token', iat = Math.floor(Date.now() / 1000), body = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud, iat, exp: iat + 3600 })}`;
const ask = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }).catch((e) => stop(`Could not reach Google: ${e.message}`));
const pass = await (await ask(aud, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${body}.${createSign('RSA-SHA256').update(body).sign(key.private_key, 'base64url')}` }) })).json();
if (!pass.access_token) stop(`Google refused the key: ${pass.error_description ?? pass.error}`);
ok('Google accepts the key');
const send = async (token, validate_only) => { const r = await ask(`https://fcm.googleapis.com/v1/projects/${key.project_id}/messages:send`, { method: 'POST', headers: { authorization: `Bearer ${pass.access_token}`, 'content-type': 'application/json' }, body: JSON.stringify({ validate_only, message: { token, data: { title: 'بالمرّة', message: 'الإشعارات شغالة.', body: JSON.stringify({ kind: 'test' }), channelId: 'default' }, android: { priority: 'HIGH' } } }) }); return { status: r.status, error: (await r.json()).error }; };
// A made-up phone: a working project answers that it does not know it. A closed one answers 403.
const trial = await send('not-a-real-phone', true);
if (trial.status === 403) stop(`Firebase Cloud Messaging is not open for this key: ${trial.error?.message}`);
if (![400, 404].includes(trial.status)) stop(`Unexpected answer from Firebase: ${trial.status} ${trial.error?.message ?? ''}`);
ok('Firebase Cloud Messaging answers');

const to = args[args.indexOf('--send') + 1];
if (args.includes('--send')) { const r = await send(to, false); if (r.status !== 200) stop(`The notice did not go: ${r.status} ${r.error?.message}`); ok('one test notice was sent'); }
if (args.includes('--apply')) {
  copyFileSync(appPath, join(root, 'mobile-app/google-services.json')); ok('mobile-app/google-services.json is in place; commit it and the next build has notices');
  const vercel = (a, input) => spawnSync('npx', ['vercel@latest', ...a], { cwd: root, input, encoding: 'utf8', shell: process.platform === 'win32' });
  for (const [name, value, secret] of [['FIREBASE_SERVICE_ACCOUNT', Buffer.from(JSON.stringify(key)).toString('base64'), true], ['PUSH_DRIVER', 'firebase', false], ['JOBS_AFTER_REQUESTS', '1', false]]) {
    vercel(['env', 'rm', name, 'production', '--yes']);
    if (vercel(['env', 'add', name, 'production', ...(secret ? ['--sensitive'] : [])], value).status !== 0) stop(`Vercel did not take ${name}. Is this computer signed in? npx vercel login`);
    ok(`${name} is set on Vercel`);
  }
  console.log('\nThe site uses them after its next deployment.');
} else console.log('\nEverything fits. Add --apply to put them in place.');
