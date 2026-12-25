// Stop hook: keeps the build running while PROGRESS.md has unticked items.
// Turn it off at any time by creating an empty file named PAUSE in the project root.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.resolve(__dirname, '..', '..');
const file = (name) => path.join(root, name);
const read = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const MAX_STALLED = 15; // stops in a row with no change to PROGRESS.md or git

const progress = read(file('PROGRESS.md'));
if (!progress || fs.existsSync(file('PAUSE'))) process.exit(0);

const open = progress.split(/\r?\n/).filter((l) => /^\s*[-*] \[ \]/.test(l));
const statePath = path.join(__dirname, 'keep-going.state.json');
if (open.length === 0 && fs.existsSync(file('HANDOVER.md'))) {
  try { fs.unlinkSync(statePath); } catch {}
  process.exit(0);
}

const gitLog = read(file('.git/logs/HEAD'));
const mark = crypto.createHash('sha1').update(progress + gitLog).digest('hex');
let state = {};
try { state = JSON.parse(read(statePath)); } catch {}
const stalled = state.mark === mark ? (state.stalled || 0) + 1 : 0;
try { fs.writeFileSync(statePath, JSON.stringify({ mark, stalled })); } catch {}
if (stalled >= MAX_STALLED) {
  try { fs.unlinkSync(statePath); } catch {}
  process.exit(0);
}

const next = open.slice(0, 3).map((l) => l.trim()).join(' | ') || 'write HANDOVER.md';
process.stdout.write(JSON.stringify({
  decision: 'block',
  reason: `The build is not finished: ${open.length} unticked item(s) in PROGRESS.md. Next: ${next}. ` +
    'Continue now without asking. If your context was reset, reread BRIEF.md and PROGRESS.md first. ' +
    'Tick an item only after running it and looking at it. If an item is truly impossible on this machine, ' +
    'mark it [~] with the reason and record it in HANDOVER.md.',
}));
