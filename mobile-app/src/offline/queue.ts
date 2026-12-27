/**
 * Underground there is no signal, so every carry step is written down first and sent after.
 * Steps leave in the order they happened. The server alone decides what is true: when it refuses
 * a step, later steps of the same parcel wait for the person, and other parcels carry on.
 * No React and no native code here, so all of it is unit-tested.
 */
export type StepKind = 'handover' | 'fail' | 'report' | 'seal';
export type Step = {
  /** Sent as the idempotency key, so a repeat is answered and never done twice. */
  id: string;
  userId: string;
  shipmentId: string;
  kind: StepKind;
  /** When it really happened, not when it was sent. */
  at: string;
  /** What people see in the list: the parcel's description. */
  title: string;
  body: Record<string, unknown>;
  /** A photo waiting on this phone. Its key replaces it once uploaded. */
  photo?: string;
  tries: number;
  status: 'waiting' | 'sending' | 'refused';
  error?: string;
  /** What the server said with a refusal, so the person can be told what to do about it. */
  details?: unknown;
};
export type NewStep = Omit<Step, 'tries' | 'status' | 'error' | 'details' | 'at'> & { at?: string };
export type Outcome = { kind: 'sent' } | { kind: 'saved' } | { kind: 'refused'; error: string; details?: unknown };
export type Refusal = { code: string; status: number; details?: unknown };
export type Halt = 'offline' | 'busy' | 'signed_out' | null;
type Deps = {
  read: () => Promise<string | null>;
  write: (text: string) => Promise<void>;
  /** Resolves when the server has it. Throws a Refusal; status 0 means there was no answer. */
  send: (step: Step, save: (change: Pick<Step, 'body' | 'photo'>) => Promise<void>) => Promise<void>;
  now?: () => number;
};

const asRefusal = (e: unknown): Refusal => (typeof e === 'object' && e !== null && 'code' in e && 'status' in e ? (e as Refusal) : { code: 'internal', status: 500 });
/** The answer to an earlier try got lost on the way, and the parcel is already where this step takes it. */
function alreadyDone(step: Step, r: Refusal): boolean {
  const state = (r.details as { state?: string } | undefined)?.state;
  return step.tries > 0 && r.code === 'wrong_state' && ((step.kind === 'fail' && state === 'handover_failed') || (step.kind === 'report' && state === 'incident'));
}

export class StepQueue {
  private items: readonly Step[] = [];
  private listeners = new Set<() => void>();
  private running: Promise<void> | null = null;
  private saving: Promise<void> = Promise.resolve();
  private who: string | null = null;
  private retryAt = 0;
  halt: Halt = null;

  constructor(private readonly deps: Deps) {}
  private now = (): number => (this.deps.now ?? Date.now)();

  subscribe = (f: () => void): (() => void) => { this.listeners.add(f); return () => this.listeners.delete(f); };
  /** A stable reference until something changes. */
  snapshot = (): readonly Step[] => this.items;
  /** Only the signed-in person's steps are ever sent; another person's wait for them. */
  setUser(id: string | null): void { this.who = id; if (id && this.halt === 'signed_out') this.halt = null; this.tell(); }

  async load(): Promise<void> {
    const text = await this.deps.read().catch(() => null);
    let saved: Step[] = [];
    try { saved = text ? (JSON.parse(text) as Step[]) : []; } catch { /* unreadable: start clean */ }
    const ids = new Set(this.items.map((i) => i.id));
    // The app may have closed in the middle of a send; the same key makes sending again safe.
    this.items = [...saved.filter((s) => !ids.has(s.id)).map((s) => (s.status === 'sending' ? { ...s, status: 'waiting' as const } : s)), ...this.items];
    this.tell();
  }
  private tell(): void { for (const f of this.listeners) f(); }
  private async change(next: readonly Step[]): Promise<void> {
    this.items = next; this.tell();
    // One write at a time, always of the newest list.
    this.saving = this.saving.then(() => this.deps.write(JSON.stringify(this.items))).catch(() => undefined);
    await this.saving;
  }
  private patch = (id: string, p: Partial<Step>): Promise<void> => this.change(this.items.map((s) => (s.id === id ? { ...s, ...p } : s)));
  private find = (id: string): Step | undefined => this.items.find((s) => s.id === id);

  /** Written to the phone before anything is sent. Then tries at once and says how it went. */
  async add(step: NewStep): Promise<Outcome> {
    if (!this.find(step.id)) await this.change([...this.items, { ...step, at: step.at ?? new Date(this.now()).toISOString(), tries: 0, status: 'waiting' }]);
    this.retryAt = 0;
    // A pass already under way may have gone past this step, so ask for one more after it.
    await this.flush();
    if (this.find(step.id)?.status === 'waiting' && this.halt === null) await this.flush();
    const left = this.find(step.id);
    return !left ? { kind: 'sent' } : left.status === 'refused' ? { kind: 'refused', error: left.error ?? 'internal', details: left.details } : { kind: 'saved' };
  }
  /** Sends a refused step again, corrected when the person changed something in it. */
  async retry(id: string, change: Record<string, unknown> = {}): Promise<void> { const s = this.find(id); if (!s) return; await this.patch(id, { status: 'waiting', body: { ...s.body, ...change }, error: undefined, details: undefined }); this.retryAt = 0; await this.flush(); }
  async drop(id: string): Promise<void> { await this.change(this.items.filter((s) => s.id !== id)); await this.flush(); }
  async clear(userId: string): Promise<void> { await this.change(this.items.filter((s) => s.userId !== userId)); }

  /** Milliseconds until another try is worth it, or null when nothing is waiting. */
  wait(): number | null { return this.ready() ? Math.max(0, this.retryAt - this.now()) : null; }
  private ready(): Step | undefined {
    const stuck = new Set(this.items.filter((s) => s.status === 'refused').map((s) => s.shipmentId));
    return this.items.find((s) => s.status === 'waiting' && s.userId === this.who && !stuck.has(s.shipmentId));
  }
  /** The network came back, or the app was opened again. */
  wake(): Promise<void> { this.retryAt = 0; return this.flush(); }

  flush(): Promise<void> { return (this.running ??= this.run().finally(() => { this.running = null; })); }
  private async run(): Promise<void> {
    if (this.now() < this.retryAt) return;
    this.halt = null;
    for (let step = this.ready(); step; step = this.ready()) {
      const { id } = step;
      await this.patch(id, { status: 'sending' });
      try {
        await this.deps.send(this.find(id)!, (c) => this.patch(id, c));
        await this.change(this.items.filter((s) => s.id !== id));
      } catch (e) {
        const r = asRefusal(e), tries = step.tries + 1;
        if (alreadyDone(step, r)) { await this.change(this.items.filter((s) => s.id !== id)); continue; }
        // No answer, a server fault, or "slow down": the step is still good, so keep it and stop here.
        if (r.status === 0 || r.status >= 500 || r.status === 429 || r.status === 401) {
          this.halt = r.status === 0 ? 'offline' : r.status === 401 ? 'signed_out' : 'busy';
          this.retryAt = this.now() + Math.min(5 * 60_000, 4000 * 2 ** Math.min(tries, 7));
          await this.patch(id, { status: 'waiting', tries });
          return;
        }
        await this.patch(id, { status: 'refused', tries, error: r.code, details: r.details });
      }
    }
  }
}
