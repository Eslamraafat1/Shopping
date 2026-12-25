// Runs type check, lint and tests, with timing. Usage: node scripts/check.mjs [tsc] [lint] [unit] [integration]
// Two at a time: the build machine has 8 GB of RAM, and three at once makes it swap.
import { spawn } from 'node:child_process';

const bin = (p) => [`node_modules/${p}`];
const jobs = {
  tsc: [...bin('typescript/bin/tsc'), '--noEmit', '--incremental', '--tsBuildInfoFile', 'node_modules/.cache/tsc.tsbuildinfo'],
  integration: [...bin('vitest/vitest.mjs'), 'run', 'tests/integration', '--reporter=dot'],
  unit: [...bin('vitest/vitest.mjs'), 'run', 'tests/unit', '--reporter=dot', '--no-isolate'],
  lint: [...bin('eslint/bin/eslint.js'), '.', '--cache', '--cache-strategy', 'content', '--cache-location', 'node_modules/.cache/eslint/', '--max-warnings=0'],
};
const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(jobs);
let failed = false;
async function run(name) {
  const args = jobs[name];
  if (!args) throw new Error(`Unknown check: ${name}`);
  const start = Date.now();
  let out = '';
  const code = await new Promise((done) => {
    const child = spawn(process.execPath, args, { env: { ...process.env, FORCE_COLOR: '0' } });
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', done);
  });
  if (code !== 0) failed = true;
  const summary = out.split('\n').filter((l) => /^\s*(Test Files|Tests)\s/.test(l)).map((l) => l.trim()).join(' | ');
  console.log(`${code === 0 ? 'PASS' : 'FAIL'} ${name} ${((Date.now() - start) / 1000).toFixed(1)}s ${summary}`);
  if (code !== 0) console.log(out.slice(-6000));
}
const queue = [...wanted];
await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); }));
process.exit(failed ? 1 : 0);
