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
    const child = spawn(process.execPath, args, { env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } });
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', done);
  });
  // eslint-disable-next-line no-control-regex
  out = out.replace(/\u001b\[[0-9;]*m/g, '');
  const summary = out.split('\n').filter((l) => /^\s*(Test Files|Tests)\s/.test(l)).map((l) => l.trim()).join(' | ');
  // A test run that reports no tests is a failure, not a pass.
  const ok = code === 0 && (!args.some((a) => a.includes('vitest')) || /Tests\s+\d+ passed/.test(summary));
  if (!ok) failed = true;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${((Date.now() - start) / 1000).toFixed(1)}s ${summary}`);
  if (!ok) console.log(out.slice(-6000));
}
const queue = [...wanted];
await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); }));
process.exit(failed ? 1 : 0);
