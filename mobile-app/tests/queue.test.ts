import { describe, expect, it } from 'vitest';
import { StepQueue, type NewStep, type Refusal, type Step } from '@/offline/queue';
import { withSteps } from '@/offline/overlay';
import type { Carry } from '@/api/types';

const refusal = (code: string, status: number, details?: unknown): Refusal => ({ code, status, details });
const step = (id: string, shipmentId = 'p1', x: Partial<NewStep> = {}): NewStep => ({ id, userId: 'me', shipmentId, kind: 'handover', title: 'كتابين', body: { to: 'commuter', sealIntact: true }, ...x });
function world(answer: (s: Step) => Refusal | undefined = () => undefined) {
  let disk: string | null = null, now = 1_000_000;
  const sent: string[] = [], set = { answer };
  const make = () => new StepQueue({ read: async () => disk, write: async (t) => { disk = t; }, now: () => now, send: async (s) => { sent.push(s.id); const r = set.answer(s); if (r) throw r; } });
  const q = make(); q.setUser('me');
  return { q, sent, set, make, disk: () => disk, later: (ms: number) => { now += ms; } };
}
const offline = () => refusal('offline', 0);

describe('offline queue', () => {
  it('sends at once when there is a network', async () => {
    const w = world();
    expect(await w.q.add(step('a'))).toEqual({ kind: 'sent' });
    expect(w.q.snapshot()).toHaveLength(0);
  });
  it('keeps steps on the phone and sends them in the order they happened', async () => {
    const w = world(offline);
    expect(await w.q.add(step('pickup'))).toEqual({ kind: 'saved' });
    expect(await w.q.add(step('deliver'))).toEqual({ kind: 'saved' });
    expect(w.q.halt).toBe('offline');
    expect(JSON.parse(w.disk()!)).toHaveLength(2);
    w.sent.length = 0; w.set.answer = () => undefined;
    await w.q.wake();
    expect(w.sent).toEqual(['pickup', 'deliver']);
    expect(w.q.snapshot()).toHaveLength(0);
  });
  it('writes the step down before it sends it', async () => {
    let disk: string | null = null, atSend: string | null = null;
    const q = new StepQueue({ read: async () => disk, write: async (t) => { disk = t; }, send: async () => { atSend = disk; } });
    q.setUser('me'); await q.add(step('a'));
    expect(JSON.parse(atSend!)[0]).toMatchObject({ id: 'a', status: 'sending' });
  });
  it('survives the app closing in the middle of a send, with the same key', async () => {
    const w = world(() => undefined);
    let release = (): void => undefined;
    const first = new StepQueue({ read: async () => null, write: async (t) => { stored = t; }, send: () => new Promise((r) => { release = () => r(); }) });
    let stored = '';
    first.setUser('me'); const pending = first.add(step('a')); await new Promise((r) => setTimeout(r, 5));
    const again = new StepQueue({ read: async () => stored, write: async () => undefined, send: async (s) => { w.sent.push(s.id); } });
    again.setUser('me'); await again.load();
    expect(again.snapshot()[0]).toMatchObject({ id: 'a', status: 'waiting' });
    await again.flush(); expect(w.sent).toEqual(['a']);
    release(); await pending;
  });
  it('stops the same parcel after a refusal and lets the others go on', async () => {
    const w = world(offline);
    for (const s of [step('a', 'p1'), step('b', 'p1'), step('c', 'p2')]) await w.q.add(s);
    w.sent.length = 0; w.set.answer = (s) => (s.id === 'a' ? refusal('wrong_code', 409) : undefined);
    await w.q.wake();
    expect(w.sent).toEqual(['a', 'c']);
    expect(w.q.snapshot().map((s) => [s.id, s.status, s.error])).toEqual([['a', 'refused', 'wrong_code'], ['b', 'waiting', undefined]]);
    // The person corrects it: the bad step goes, the rest follows.
    w.set.answer = () => undefined; await w.q.drop('a');
    expect(w.sent).toEqual(['a', 'c', 'b']);
  });
  it('waits longer after each failure and tries again when the network returns', async () => {
    const w = world(offline);
    await w.q.add(step('a')); const first = w.q.wait()!;
    await w.q.flush(); expect(w.sent).toHaveLength(1);
    w.later(first); await w.q.flush(); expect(w.sent).toHaveLength(2);
    expect(w.q.wait()!).toBeGreaterThan(first);
    await w.q.wake(); expect(w.sent).toHaveLength(3);
  });
  it('treats a lost answer as done when the parcel is already there', async () => {
    const w = world(offline);
    await w.q.add(step('f', 'p1', { kind: 'fail', body: { reason: 'no_answer' } }));
    w.set.answer = () => refusal('wrong_state', 409, { state: 'handover_failed' });
    await w.q.wake(); expect(w.q.snapshot()).toHaveLength(0);
  });
  it('does not hide a real conflict on the first try', async () => {
    const w = world(() => refusal('wrong_state', 409, { state: 'handover_failed' }));
    expect(await w.q.add(step('f', 'p1', { kind: 'fail', body: {} }))).toMatchObject({ kind: 'refused', error: 'wrong_state' });
  });
  it('keeps why a step was refused, and sends it again with the correction under the same key', async () => {
    const w = world((s) => (s.body.sealNumber === 'BM-1002' ? undefined : refusal('seal_mismatch', 409, { retry: true })));
    expect(await w.q.add(step('a', 'p1', { body: { to: 'commuter', sealIntact: true, sealNumber: 'BM-1020' } }))).toEqual({ kind: 'refused', error: 'seal_mismatch', details: { retry: true } });
    expect(w.q.snapshot()[0]).toMatchObject({ status: 'refused', details: { retry: true } });
    await w.q.retry('a', { sealNumber: 'BM-1002' });
    expect(w.sent).toEqual(['a', 'a']); expect(w.q.snapshot()).toHaveLength(0);
  });
  it("never sends another person's steps", async () => {
    const w = world(offline);
    await w.q.add(step('a')); w.q.setUser('someone-else'); w.set.answer = () => undefined; w.sent.length = 0;
    await w.q.wake(); expect(w.sent).toEqual([]);
    w.q.setUser('me'); await w.q.wake(); expect(w.sent).toEqual(['a']);
  });
  it('keeps steps when the session ended or the server is busy', async () => {
    const w = world(() => refusal('unauthenticated', 401));
    await w.q.add(step('a')); expect(w.q.halt).toBe('signed_out');
    w.set.answer = () => refusal('too_many_requests', 429); await w.q.wake(); expect(w.q.halt).toBe('busy');
    expect(w.q.snapshot()).toHaveLength(1);
  });
  it('keeps the uploaded photo key, so a photo goes up once', async () => {
    let uploads = 0, fail = true, disk: string | null = null;
    const q = new StepQueue({ read: async () => disk, write: async (t) => { disk = t; }, now: () => 0, send: async (s, save) => {
      if (s.photo) { uploads++; await save({ body: { ...s.body, photoKey: 'k' }, photo: undefined }); }
      if (fail) throw offline();
    } });
    q.setUser('me'); await q.add(step('s', 'p1', { kind: 'seal', photo: 'file:///x.jpg' }));
    fail = false; await q.wake();
    expect([uploads, q.snapshot().length]).toEqual([1, 0]);
  });
});

describe('what the screen shows before the server answers', () => {
  const carry = { shipmentId: 'p1', status: 'accepted', state: 'sealed' } as Carry;
  const saved = (body: Record<string, unknown>, x: Partial<Step> = {}): Step => ({ ...step('a'), at: '', tries: 1, status: 'waiting', body, ...x }) as Step;
  it('moves on after an unsent pickup', () => expect(withSteps(carry, [saved({ to: 'commuter', sealIntact: true })])).toMatchObject({ status: 'carrying', state: 'in_transit', unsent: true, finished: false }));
  it('finishes after an unsent delivery', () => expect(withSteps(carry, [saved({ to: 'commuter' }), saved({ to: 'recipient' })])).toMatchObject({ state: 'delivered', finished: true }));
  it('stays put when the server refused', () => expect(withSteps(carry, [saved({ to: 'commuter' }, { status: 'refused', error: 'wrong_code' })])).toMatchObject({ status: 'accepted', stuck: 'wrong_code' }));
  it('stops everything on a broken seal', () => expect(withSteps(carry, [saved({ to: 'commuter', sealIntact: false })])).toMatchObject({ state: 'incident' }));
  it('stops everything when the seal shows another number', () => expect(withSteps(carry, [saved({ to: 'commuter', sealIntact: true, sealDiffers: true })])).toMatchObject({ state: 'incident' }));
  it("ignores other parcels' steps", () => expect(withSteps(carry, [saved({ to: 'commuter' }, { shipmentId: 'p2' })])).toMatchObject({ state: 'sealed', unsent: false }));
});
