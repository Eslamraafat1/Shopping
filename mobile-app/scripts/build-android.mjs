// Builds the Android app on this computer, without an Expo account.
//   npm run build:android -- apk http://192.168.1.6:4310   a test app that talks to the site on this computer
//   npm run build:android -- aab https://your-domain.com   the bundle for Google Play, signed with the upload key
// Needs JAVA_HOME (JDK 17), ANDROID_HOME and, for aab, KEYSTORE_PROPERTIES: a file with storeFile, storePassword, keyAlias, keyPassword.
// UNSIGNED=1 leaves the bundle without a signature, for a build on another computer; sign it here with `npm run sign:android -- <file>`.
// The work happens in BUILD_DIR, a short path, because Windows cannot compile deep folders.
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [kind, url] = process.argv.slice(2), here = resolve(dirname(fileURLToPath(import.meta.url)), '..'), store = kind === 'aab', unsigned = store && process.env.UNSIGNED === '1';
const stop = (m) => { console.error(m); process.exit(1); };
if (!['apk', 'aab'].includes(kind) || !/^https?:\/\//.test(url ?? '')) stop('Usage: npm run build:android -- apk|aab <address of the site>');
if (store && !url.startsWith('https://')) stop('The store app needs an https address.');
for (const k of ['JAVA_HOME', 'ANDROID_HOME', ...(store && !unsigned ? ['KEYSTORE_PROPERTIES'] : [])]) if (!process.env[k] || !existsSync(process.env[k])) stop(`${k} is missing or points nowhere.`);

const work = process.env.BUILD_DIR ?? (process.platform === 'win32' ? 'D:/bm' : join(here, '.android-build')), out = resolve(process.env.OUT_DIR ?? join(here, 'dist-android'));
const env = { ...process.env, EXPO_PUBLIC_API_URL: url, EXPO_PUBLIC_SITE_URL: url, APP_VARIANT: store ? 'production' : 'development', NODE_ENV: 'production', CMAKE_BUILD_PARALLEL_LEVEL: '2' };
const run = (cmd, args, cwd) => { console.log(`> ${cmd} ${args.join(' ')}`); const r = spawnSync(cmd, args, { cwd, env, stdio: 'inherit', shell: process.platform === 'win32' }); if (r.status !== 0) stop(`${cmd} failed`); };

mkdirSync(work, { recursive: true });
const lock = readFileSync(join(here, 'package-lock.json'), 'utf8'), stamp = join(work, '.installed'), installed = existsSync(stamp) && readFileSync(stamp, 'utf8') === lock;
// Each entry is removed first: Node on Windows can crash when it copies a folder over an existing one.
const skip = new Set(['node_modules', 'dist', 'dist-web', 'dist-android', '.expo', 'android', 'ios', '.android-build']);
for (const name of readdirSync(here)) if (!skip.has(name)) { rmSync(join(work, name), { recursive: true, force: true }); cpSync(join(here, name), join(work, name), { recursive: true }); }
if (!installed) { run('npm', ['ci', '--prefer-offline', '--no-audit', '--no-fund'], work); writeFileSync(stamp, lock); }
run('npx', ['expo', 'prebuild', '-p', 'android', '--clean', '--no-install'], work);

const android = join(work, 'android'), gradle = join(android, 'app/build.gradle'), props = join(android, 'gradle.properties');
if (unsigned) {
  const was = readFileSync(gradle, 'utf8'), bare = was.replace(/(release \{[\s\S]*?signingConfig )signingConfigs\.debug/, '$1null');
  if (bare === was) stop('The signing part of build.gradle has changed; update this script.');
  writeFileSync(gradle, bare);
} else if (store) {
  const was = readFileSync(gradle, 'utf8'), file = JSON.stringify(resolve(process.env.KEYSTORE_PROPERTIES).replaceAll('\\', '/'));
  const signed = was
    .replace('    signingConfigs {\n', `    signingConfigs {\n        upload {\n            def k = new Properties()\n            file(${file}).withInputStream { k.load(it) }\n            storeFile file(k.storeFile)\n            storePassword k.storePassword\n            keyAlias k.keyAlias\n            keyPassword k.keyPassword\n        }\n`)
    .replace(/(release \{[\s\S]*?signingConfig signingConfigs\.)debug/, '$1upload');
  if (!signed.includes('signingConfigs.upload') || !signed.includes('        upload {')) stop('The signing part of build.gradle has changed; update this script.');
  writeFileSync(gradle, signed);
}
// Small settings, so it also finishes on a computer with 8 GB of memory. Phones only: x86 is for emulators.
writeFileSync(props, `${readFileSync(props, 'utf8').replace(/^org\.gradle\.(jvmargs|parallel)=.*$/gm, '').replace(/^reactNativeArchitectures=.*$/m, `reactNativeArchitectures=${process.env.ARCHS ?? 'armeabi-v7a,arm64-v8a'}`)}
org.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=768m
org.gradle.parallel=false
org.gradle.workers.max=2
kotlin.compiler.execution.strategy=in-process
`);
run(process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew', [store ? ':app:bundleRelease' : ':app:assembleRelease', '--no-daemon', '--console=plain'], android);
mkdirSync(out, { recursive: true });
const made = join(android, 'app/build/outputs', store ? 'bundle/release/app-release.aab' : 'apk/release/app-release.apk'), to = join(out, `belmarra-${store ? 'store.aab' : 'test.apk'}`);
copyFileSync(made, to); console.log(`Done: ${to}`);
