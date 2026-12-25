import { getHandle } from '@/db/client';
import type { Actor } from './actor';

type Message = { s?: string; c?: string; u?: string };
type Watcher = { wants: (m: Message) => boolean; send: () => void };
const hub = globalThis as unknown as { __belmarraLive?: { watchers: Set<Watcher>; ready: Promise<void> } };

/** One database listener for the whole process, shared by every open page. */
function watchers(): Set<Watcher> {
  if (!hub.__belmarraLive) {
    const set = new Set<Watcher>();
    const ready = getHandle().then((h) => h.listen((payload) => {
      let m: Message;
      try { m = JSON.parse(payload) as Message; } catch { return; }
      for (const w of set) if (w.wants(m)) w.send();
    }));
    ready.catch((e: unknown) => { console.error('[live]', e); hub.__belmarraLive = undefined; });
    hub.__belmarraLive = { watchers: set, ready };
  }
  return hub.__belmarraLive.watchers;
}
/** Staff see everything; others only their own companies and inbox. */
export const wantsFor = (a: Actor | null, shipmentId?: string) => (m: Message): boolean =>
  (shipmentId !== undefined && m.s === shipmentId) || (a?.kind === 'user' && (a.staff !== null || m.u === a.userId || a.companies.some((c) => c.id === m.c)));

/** The stream says only "something changed". The page then asks the API, which checks permission as always. */
export function liveStream(wants: (m: Message) => boolean, signal: AbortSignal): Response {
  const encode = new TextEncoder();
  let stop = (): void => undefined;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (s: string): void => { try { controller.enqueue(encode.encode(s)); } catch { stop(); } };
      const watcher: Watcher = { wants, send: () => write('event: change\ndata: 1\n\n') };
      const beat = setInterval(() => write(': beat\n\n'), 25_000);
      // Hosts cut long requests; ending first lets the browser reconnect cleanly.
      const end = setTimeout(() => stop(), Number(process.env.LIVE_MAX_SECONDS ?? 280) * 1000);
      stop = () => { clearInterval(beat); clearTimeout(end); watchers().delete(watcher); try { controller.close(); } catch { /* already closed */ } };
      signal.addEventListener('abort', () => stop());
      watchers().add(watcher);
      write('retry: 3000\nevent: ready\ndata: 1\n\n');
    },
    cancel() { stop(); },
  });
  return new Response(body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}
