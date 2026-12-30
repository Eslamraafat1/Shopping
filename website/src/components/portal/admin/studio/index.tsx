'use client';
import './studio.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from 'next-themes';
import { Icon, type IconName } from '@/components/ui/icon';
import { Button, Failed, Loading, toast } from '@/components/ui/kit';
import { allStops } from '@/config/nav';
import { api, ApiError, type Json } from '@/lib/api';
import { num } from '@/lib/format';
import { emptySite, type SiteLive } from '@/lib/site-live';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import type { publishSite, siteDesk } from '@/server/site';
import { hitAt, indexOf, outline, show, type Catalogue, type Hit } from './frame';
import { Colours, Facts, Pictures, Stops, Versions, Words } from './panels';

export type Desk = Json<Awaited<ReturnType<typeof siteDesk>>>;
export type Tab = 'words' | 'pics' | 'colours' | 'facts' | 'stops' | 'versions';
export type Change = { id: string; tab: Tab; label: string; undo: (d: SiteLive) => SiteLive; pick?: Hit };
export const without = <V,>(o: Record<string, V>, k: string): Record<string, V> => Object.fromEntries(Object.entries(o).filter(([x]) => x !== k));

export function Studio() {
  const desk = useApi<Desk>('/admin/site'), cat = useApi<Catalogue>('/admin/site/catalogue');
  if (desk.error || cat.error) return <Failed error={desk.error ?? cat.error} retry={() => { void desk.refetch(); void cat.refetch(); }} />;
  if (!desk.data || !cat.data) return <Loading />;
  return <Bench key="bench" desk={desk.data} cat={cat.data} />;
}
/** Everything on the way from what is live to the draft. Each one can be taken back alone. */
function changesOf(live: SiteLive, d: SiteLive, i: 0 | 1, t: (ar: string, en: string) => string): Change[] {
  const keys = (a: object, b: object): string[] => [...new Set([...Object.keys(a), ...Object.keys(b)])], same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b), back = <V,>(o: Record<string, V>, was: Record<string, V>, k: string): Record<string, V> => (k in was ? { ...o, [k]: was[k]! } : without(o, k));
  return [
    ...keys(live.words, d.words).filter((k) => !same(live.words[k], d.words[k])).map((k): Change => ({ id: `w${k}`, tab: 'words', label: (d.words[k] ?? k.split('|'))[i] ?? '', pick: { kind: 'word', key: k }, undo: (x) => ({ ...x, words: back(x.words, live.words, k) }) })),
    ...keys(live.pics, d.pics).filter((k) => !same(live.pics[k], d.pics[k])).map((k): Change => ({ id: `p${k}`, tab: 'pics', label: t('صورة', 'Picture'), pick: { kind: 'pic', name: k }, undo: (x) => ({ ...x, pics: back(x.pics, live.pics, k) }) })),
    ...(same(live.colours, d.colours) ? [] : [{ id: 'c', tab: 'colours', label: t('ألوان', 'Colours'), undo: (x: SiteLive) => ({ ...x, colours: live.colours }) } satisfies Change]),
    ...(same(live.facts, d.facts) ? [] : [{ id: 'f', tab: 'facts', label: t('بيانات الشركة', 'Company details'), undo: (x: SiteLive) => ({ ...x, facts: live.facts }) } satisfies Change]),
    ...(same([...live.hidden].sort(), [...d.hidden].sort()) ? [] : [{ id: 'h', tab: 'stops', label: t('محطات الرئيسية', 'Home stops'), undo: (x: SiteLive) => ({ ...x, hidden: live.hidden }) } satisfies Change]),
  ];
}
const paint = { words: '#ffa91f', pics: '#1fa9d6', colours: '#f0a4d3', facts: '#a4cf3f', stops: '#fbf1f7', versions: '#fbf1f7' } as const;

function Bench({ desk, cat }: { desk: Desk; cat: Catalogue }) {
  const { l: here, t } = useT(), { resolvedTheme } = useTheme();
  // The draft starts from what was live when the studio opened. News from the server never overwrites work in hand.
  const [live, setLive] = useState<SiteLive>({ ...emptySite, ...(desk.live as SiteLive) }), [draft, setDraft] = useState(live), [base, setBase] = useState<string | null>(desk.versions[0]?.id ?? null);
  const [path, setPath] = useState('/'), [l, setL] = useState<'ar' | 'en'>(here), [phone, setPhone] = useState(false), [edit, setEdit] = useState(true), [tab, setTab] = useState<Tab>('words'), [pick, setPick] = useState<Hit>({ kind: 'none' }), [gone, setGone] = useState(0), [ready, setReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null), floor = useRef<HTMLDivElement>(null), shown = useRef(live), now = useRef({ draft, edit, l, live }), [size, setSize] = useState({ w: 900, h: 600 });
  useEffect(() => { now.current = { draft, edit, l, live }; });
  const index = useMemo(() => indexOf(cat, draft, l), [cat, draft, l]), find = useRef(index); useEffect(() => { find.current = index; }, [index]);
  const changes = useMemo(() => changesOf(live, draft, here === 'ar' ? 0 : 1, t), [live, draft, here, t]);
  useEffect(() => { const el = floor.current; if (!el) return; const o = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); o.observe(el); return () => o.disconnect(); }, []);
  useEffect(() => { if (!changes.length) return; const stop = (e: BeforeUnloadEvent): void => e.preventDefault(); addEventListener('beforeunload', stop); return () => removeEventListener('beforeunload', stop); }, [changes.length]);
  /** The page in the frame has opened: show the draft on it, and listen for what is clicked. */
  const opened = useCallback((): void => {
    const win = frame.current?.contentWindow, doc = win?.document; if (!win || !doc?.body || win.location.href === 'about:blank') return;
    const m = /^\/(ar|en)(\/.*)?$/.exec(win.location.pathname); if (m) { setL(m[1] as 'ar' | 'en'); setPath(m[2] ?? '/'); }
    const lang = (m?.[1] ?? now.current.l) as 'ar' | 'en', s = doc.createElement('style'); s.textContent = outline; doc.body.append(s); doc.documentElement.classList.toggle('bm-edit', now.current.edit);
    show(win, cat, now.current.live, now.current.draft, lang); shown.current = now.current.draft; setReady(true);
    let hot: Element | null = null;
    doc.addEventListener('pointermove', (e) => { if (!now.current.edit) return; const { el } = hitAt(doc, e.clientX, e.clientY, find.current); if (el !== hot) { hot?.classList.remove('bm-hot'); el?.classList.add('bm-hot'); hot = el; } }, { passive: true });
    doc.addEventListener('click', (e) => {
      if (!now.current.edit) return; e.preventDefault(); e.stopImmediatePropagation();
      const { hit, el } = hitAt(doc, e.clientX, e.clientY, find.current); doc.querySelectorAll('.bm-on').forEach((x) => x.classList.remove('bm-on')); el?.classList.add('bm-on'); setPick(hit);
      if (hit.kind === 'none') toast(t('الجزء ده فيه رقم أو اسم بيتغيّر لوحده، أو رسمة. جرّب تدوس على جملة تانية.', 'This part holds a live number or name, or a drawing. Try another text.')); else setTab(hit.kind === 'word' ? 'words' : 'pics');
    }, true);
  }, [cat, t]);
  // A fast page may have finished before this listener was ready.
  useEffect(() => { const f = frame.current; if (f?.contentDocument?.readyState === 'complete' && f.contentWindow?.location.href !== 'about:blank') opened(); }, [opened]);
  useEffect(() => { const win = frame.current?.contentWindow; if (!ready || !win?.document.body) return; show(win, cat, shown.current, draft, l); shown.current = draft; }, [draft, cat, l, ready]);
  useEffect(() => { frame.current?.contentDocument?.documentElement.classList.toggle('bm-edit', edit); }, [edit]);
  const go = (p: string, lang = l): void => { setPath(p); setL(lang); setReady(false); setPick({ kind: 'none' }); if (frame.current) frame.current.src = `/${lang}${p === '/' ? '' : p}`; };
  const publish = useAction(() => api<Json<Awaited<ReturnType<typeof publishSite>>>>('PUT', '/admin/site', { base, value: draft }), t('وصل. الموقع اتحدّث قدام الناس.', 'Arrived. Visitors see the new site.'), (r) => { setGone((n) => n + 1); setBase(r.id); setLive(draft); });
  const clash = publish.error instanceof ApiError && publish.error.code === 'conflict';
  const w = phone ? 390 : 1360, k = phone ? Math.min(1, (size.h - 40) / 780, (size.w - 24) / 390) : Math.min(1, (size.w - 32) / 1360), h = phone ? 780 : Math.max(500, (size.h - 44) / k);
  const tabs: [Tab, IconName, string][] = [['words', 'message', t('الكلام', 'Words')], ['pics', 'camera', t('الصور', 'Pictures')], ['colours', 'brush', t('الألوان', 'Colours')], ['facts', 'shop', t('بيانات الشركة', 'Company')], ['stops', 'line', t('المحطات', 'Stops')], ['versions', 'clock', t('النسخ', 'Versions')]];
  const put = (f: (d: SiteLive) => SiteLive): void => setDraft(f);
  return (
    <div className="-mx-4 -my-6 grid md:-mx-8 md:-my-8 xl:h-dvh xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="flex min-w-0 flex-col max-xl:h-[78svh]">
        <header className="flex flex-wrap items-center gap-2 border-b-2 border-grout bg-surface px-4 py-2">
          <h1 className="me-3 font-display text-xl font-extrabold">{t('استوديو الموقع', 'Website studio')}</h1>
          <label><span className="sr-only">{t('الصفحة', 'Page')}</span><select value={allStops.some((s) => s.path === path) ? path : ''} onChange={(e) => go(e.target.value)} className="min-h-11 max-w-48 rounded-md border-2 border-grout bg-surface px-2 font-semibold">{allStops.some((s) => s.path === path) ? null : <option value="">{path}</option>}{allStops.map((s) => <option key={s.path} value={s.path}>{s[here]}</option>)}</select></label>
          <Switch label={t('طريقة العمل', 'Mode')} value={edit} onChange={setEdit} on={[true, 'brush', t('عدّل', 'Edit')]} off={[false, 'play', t('اتفرّج', 'Browse')]} />
          <Switch label={t('الشاشة', 'Screen')} value={phone} onChange={setPhone} on={[false, 'home', t('كمبيوتر', 'Desktop')]} off={[true, 'phone', t('موبايل', 'Phone')]} />
          <button type="button" onClick={() => go(path, l === 'ar' ? 'en' : 'ar')} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold hover:bg-grout/60"><Icon name="globe" />{l === 'ar' ? 'English' : 'العربية'}</button>
          <a href={`/${l}${path === '/' ? '' : path}`} target="_blank" rel="noopener" className="ms-auto inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold hover:bg-grout/60"><Icon name="arrow" />{t('افتح الموقع', 'Open the site')}</a>
        </header>
        <div ref={floor} className="studio-floor relative min-h-0 flex-1 overflow-hidden" data-scheme={resolvedTheme}>
          <motion.div initial={false} animate={{ width: w * k, height: h * k }} transition={{ type: 'spring', stiffness: 170, damping: 24 }} className={`absolute inset-x-0 top-4 mx-auto overflow-hidden bg-[#2b0f25] ${phone ? 'rounded-[1.6rem] ring-8 ring-[#2b0f25]' : 'rounded-lg'}`}>
            <iframe ref={frame} onLoad={opened} src={`/${here}`} title={t('الموقع زي ما الناس بتشوفه', 'The website as visitors see it')} className="origin-top-left bg-white" style={{ width: w, height: h, transform: `scale(${k})`, position: 'absolute', left: 0, top: 0 }} />
          </motion.div>
          {ready ? null : <p role="status" className="absolute inset-x-0 bottom-10 text-center font-semibold text-[#fbf1f7]">{t('بنفتح الصفحة', 'Opening the page')}</p>}
        </div>
        <Train changes={changes} gone={gone} busy={publish.isPending} onPick={(c) => { setTab(c.tab); if (c.pick) setPick(c.pick); }} onDrop={(c) => put(c.undo)} onGo={() => publish.mutate()} />
        {clash ? <p role="alert" className="flex flex-wrap items-center gap-3 bg-bad px-4 py-2 font-semibold text-surface">{t('حد تاني نشر تعديلات وإنت شغال. افتح الصفحة من جديد عشان تشوفها الأول.', 'Someone else published while you were working. Reload to see their changes first.')}</p> : null}
      </div>
      <aside aria-label={t('أدوات التعديل', 'Editing tools')} className="flex min-h-0 flex-col border-s-2 border-grout bg-surface">
        <div role="tablist" aria-label={t('أدوات التعديل', 'Editing tools')} className="grid grid-cols-6 border-b-2 border-grout">{tabs.map(([id, icon, name]) => <button key={id} type="button" role="tab" id={`studio-${id}`} aria-controls="studio-panel" aria-selected={tab === id} onClick={() => setTab(id)} className={`relative grid min-h-16 content-center justify-items-center gap-1 px-1 text-xs font-semibold leading-tight ${tab === id ? '' : 'text-ink-muted hover:bg-grout/40'}`}><Icon name={icon} dot="var(--mango)" />{name}{tab === id ? <motion.i layoutId="studio-tab" className="absolute inset-x-1 -bottom-0.5 h-1.5 rounded-full bg-mango" /> : null}</button>)}</div>
        <div role="tabpanel" id="studio-panel" aria-labelledby={`studio-${tab}`} className="min-h-0 flex-1 overflow-y-auto p-5">
          {tab === 'words' ? <Words cat={cat} draft={draft} put={put} pick={pick.kind === 'word' ? pick.key : null} onPick={(key) => setPick(key ? { kind: 'word', key } : { kind: 'none' })} /> : tab === 'pics' ? <Pictures cat={cat} draft={draft} put={put} pick={pick.kind === 'pic' ? pick.name : null} onPick={(name) => setPick(name ? { kind: 'pic', name } : { kind: 'none' })} /> : tab === 'colours' ? <Colours draft={draft} put={put} /> : tab === 'facts' ? <Facts draft={draft} put={put} /> : tab === 'stops' ? <Stops draft={draft} put={put} go={() => { if (path !== '/') go('/'); }} /> : <Versions desk={desk} busy={changes.length > 0} />}
        </div>
      </aside>
    </div>
  );
}
function Switch({ label, value, onChange, on, off }: { label: string; value: boolean; onChange: (v: boolean) => void; on: [boolean, IconName, string]; off: [boolean, IconName, string] }) {
  return <div role="group" aria-label={label} className="inline-flex rounded-md bg-bg p-0.5">{[on, off].map(([v, icon, name]) => <button key={name} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={`inline-flex min-h-10 items-center gap-2 rounded px-3 font-semibold ${value === v ? 'bg-ink text-bg' : 'hover:bg-grout/60'}`}><Icon name={icon} dot="var(--mango)" />{name}</button>)}</div>;
}
/** Each change waits in its own wagon. Publishing is the train leaving the station. */
function Train({ changes, gone, busy, onPick, onDrop, onGo }: { changes: Change[]; gone: number; busy: boolean; onPick: (c: Change) => void; onDrop: (c: Change) => void; onGo: () => void }) {
  const { l, t } = useT(), far = l === 'ar' ? 1 : -1;
  return (
    <footer className="flex items-stretch gap-4 bg-[#2b0f25] px-4 py-3 text-[#fbf1f7]">
      <div className="train-track relative min-w-0 flex-1 overflow-x-auto overflow-y-hidden pb-2.5" tabIndex={0} role="region" aria-label={t('التعديلات اللي مستنية النشر', 'Changes waiting to be published')}>
        <AnimatePresence mode="wait"><motion.ul key={gone} exit={{ x: `${far * -110}vw`, transition: { duration: 1.1, ease: [0.6, 0, 0.9, 0.5] } }} initial={gone ? { x: `${far * 40}vw`, opacity: 0 } : false} animate={{ x: 0, opacity: 1 }} className="flex min-h-12 w-max items-end gap-1.5">
          <li aria-hidden className="wagon w-16 rounded-ss-[1.4rem]! bg-[#fbf1f7]"><i className="absolute start-2 top-2 h-4 w-6 rounded-sm bg-[#1fa9d6]" /></li>
          <AnimatePresence initial={false}>{changes.map((c) => <motion.li key={c.id} layout initial={{ y: -46, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className="wagon flex items-center text-[#2b0f25]" style={{ background: paint[c.tab] }}><button type="button" onClick={() => onPick(c)} className="h-full max-w-40 truncate ps-3 font-semibold">{c.label}</button><button type="button" onClick={() => onDrop(c)} aria-label={t(`شيل: ${c.label}`, `Take back: ${c.label}`)} className="grid h-full w-10 place-items-center"><Icon name="close" className="size-4" /></button></motion.li>)}</AnimatePresence>
          {changes.length === 0 ? <li className="self-center ps-3 text-sm">{gone ? t('القطر طلع. الرصيف فاضي لتعديلات جديدة.', 'The train has left. The platform is free for new changes.') : t('دوس على أي جملة أو صورة في الموقع. كل تعديل هيركب عربية هنا.', 'Click any text or picture on the site. Each change boards a wagon here.')}</li> : null}
        </motion.ul></AnimatePresence>
      </div>
      <Button onClick={onGo} busy={busy} disabled={changes.length === 0} icon="play" className="shrink-0 self-center bg-[#ffa91f]! text-[#2b0f25]!">{changes.length ? t(`انشر (${num(changes.length, l)})`, `Publish (${changes.length})`) : t('انشر', 'Publish')}</Button>
    </footer>
  );
}
