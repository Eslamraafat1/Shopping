// Signs a store bundle that was built without a key.   npm run sign:android -- path/to/belmarra-store.aab
// Needs JAVA_HOME (JDK 17) and KEYSTORE_PROPERTIES: a file with storeFile, storePassword, keyAlias, keyPassword. The key never leaves this computer.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const file = process.argv[2], JAVA_HOME = process.env.JAVA_HOME, KEYSTORE_PROPERTIES = process.env.KEYSTORE_PROPERTIES, stop = (m) => { console.error(m); process.exit(1); };
if (!file || !existsSync(file)) stop('Usage: npm run sign:android -- <file.aab>');
if (!JAVA_HOME || !KEYSTORE_PROPERTIES || !existsSync(KEYSTORE_PROPERTIES)) stop('JAVA_HOME or KEYSTORE_PROPERTIES is missing.');
const k = Object.fromEntries(readFileSync(KEYSTORE_PROPERTIES, 'utf8').split(/\r?\n/).filter((x) => x.includes('=')).map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]));
const run = (args) => spawnSync(join(JAVA_HOME, 'bin', 'jarsigner'), args, { env: { ...process.env, STORE_PASS: k.storePassword, KEY_PASS: k.keyPassword }, encoding: 'utf8' });
const out = file.replace(/\.aab$/, '') + '-signed.aab';
const signed = run(['-keystore', k.storeFile, '-storepass:env', 'STORE_PASS', '-keypass:env', 'KEY_PASS', '-sigalg', 'SHA256withRSA', '-digestalg', 'SHA-256', '-signedjar', out, file, k.keyAlias]);
if (signed.status !== 0) stop(signed.stdout + signed.stderr);
if (!/jar verified/.test(run(['-verify', out]).stdout)) stop('The signature could not be verified.');
console.log(`Signed and verified: ${out}`);
