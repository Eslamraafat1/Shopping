'use client';
import './control.css';
import { useState, type ReactNode } from 'react';
import { Reorder } from 'motion/react';
import { Icon } from '@/components/ui/icon';
import { Button, Dialog, Failed, Loading } from '@/components/ui/kit';
import { Link } from '@/i18n/navigation';
import type { Json } from '@/lib/api';
import { num, time } from '@/lib/format';
import { useT } from '@/lib/t';
import { useApi } from '@/lib/use-api';
import type * as O from '@/server/operations';
import { Block, BoardRow, DayClock, Feed, StateMap, useKept } from './parts';
import { NightMap } from './stage';

type Health = Json<Awaited<ReturnType<typeof O.health>>>;
type Map_ = Json<Awaited<ReturnType<typeof O.networkMap>>>;
type Pulse = Json<Awaited<ReturnType<typeof O.pulse>>>;
const alerts: Record<string, [string, string, string]> = {
  late_parcels: ['شحنة عدّت ميعادها', 'parcels are past their time', '/admin/shipments'], open_incidents: ['بلاغ مفتوح', 'reports are open', '/admin/trouble'], people_waiting_for_review: ['شخص مستني التوثيق', 'people are waiting for review', '/admin/commuters'],
};
const blocks = [['board', 'لوحة الأرقام', 'Number board'], ['feed', 'اللي بيحصل دلوقتي', 'Happening now'], ['clock', 'ساعة اليوم', 'Clock of the day'], ['line', 'الشحنات على الخط', 'Parcels along the line']] as const;
type BlockId = (typeof blocks)[number][0];
const wide: BlockId[] = ['line'];

export function Room() {
  const { l, t } = useT(), h = useApi<Health>('/admin/health', 30_000), m = useApi<Map_>('/admin/map', 60_000), p = useApi<Pulse>('/admin/pulse', 30_000);
  const [kept, keep] = useKept<{ order: BlockId[]; off: BlockId[] }>('control-room', { order: blocks.map((b) => b[0]), off: [] }), [arrange, setArrange] = useState(false);
  if (h.error) return <Failed error={h.error} retry={() => void h.refetch()} />;
  if (!h.data) return <Loading />;
  const d = h.data, area = (id: string): string => { const a = m.data?.areas.find((x) => x.id === id); return a ? (l === 'ar' ? a.nameAr : a.nameEn) : '…'; };
  // An older saved order never hides a block that was added later.
  const order = [...kept.order.filter((x) => blocks.some((b) => b[0] === x)), ...blocks.map((b) => b[0]).filter((x) => !kept.order.includes(x))], title = (id: BlockId): string => { const b = blocks.find((x) => x[0] === id)!; return t(b[1], b[2]); }, pounds = (n: number): string => num(Math.round(n / 100), l);
  const body: Record<BlockId, () => ReactNode> = {
    board: () => <section key="board" aria-label={title('board')} className="rounded-xl bg-[#1c0a18] p-5 text-[#fbf1f7] md:p-7"><h2 className="mb-3 text-2xl font-extrabold">{title('board')}</h2>
      <BoardRow n={num(d.createdToday, l)} label={t('شحنة في ٢٤ ساعة', 'parcels in 24 hours')} href="/admin/shipments" light="go" /><BoardRow n={num(d.deliveredToday, l)} label={t('وصلت', 'arrived')} light="go" /><BoardRow n={num(d.waitingForMatch, l)} label={t('مستنية مشوار', 'waiting for a trip')} href="/admin/demand" light={d.waitingForMatch ? 'wait' : 'go'} /><BoardRow n={num(d.tripsNext24h, l)} label={t('مشوار جاي', 'trips coming')} light={d.tripsNext24h ? 'go' : 'stop'} /><BoardRow n={pounds(d.revenueToday)} unit={t('جنيه', 'EGP')} label={t('إيراد في ٢٤ ساعة', 'revenue in 24 hours')} light="go" /><BoardRow n={pounds(d.cashHeld)} unit={t('جنيه', 'EGP')} label={t('كاش مع الناس', 'cash with people')} light={d.cashHeld ? 'wait' : 'go'} /></section>,
    feed: () => <Block key="feed" title={title('feed')} action={<span className="inline-flex items-center gap-2 text-sm font-semibold"><i aria-hidden className="size-2.5 animate-pulse rounded-full bg-ok motion-reduce:animate-none" />{t('مباشر', 'Live')}</span>}>{p.data ? p.data.events.length ? <Feed events={p.data.events} area={area} /> : <p className="py-8 text-ink-muted">{t('لسه مفيش حركة. أول شحنة تتحرك هتظهر هنا لوحدها.', 'Nothing has moved yet. The first parcel to move appears here by itself.')}</p> : <Loading rows={2} />}</Block>,
    clock: () => <Block key="clock" title={title('clock')}>{p.data ? <DayClock hours={p.data.hours} /> : <Loading rows={2} />}</Block>,
    line: () => <Block key="line" title={title('line')} action={<Link href="/admin/shipments" className="inline-flex min-h-11 items-center gap-2 font-semibold underline decoration-mango decoration-4 underline-offset-4">{t('كل الشحنات', 'Every shipment')}</Link>}><StateMap states={d.states as Record<string, number>} /></Block>,
  };
  return (
    <>
      <div className="relative -mx-4 -mt-6 mb-6 overflow-hidden md:-mx-8 md:-mt-8">
        {m.data ? <NightMap areas={m.data.areas} flows={m.data.flows.map((f) => ({ ...f, label: t(`${num(f.n, l)} مشوار`, `${num(f.n, l)} trips`) }))} /> : <div className="night h-[34rem] xl:h-[38rem]" />}
        {/* The five-second answer comes first, in words. */}
        <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-4 bg-gradient-to-b from-[#1c0a18] to-transparent p-5 pb-16 text-[#fbf1f7] md:p-8 md:pb-20">
          <div><h1 className="text-4xl font-extrabold leading-tight md:text-6xl">{d.healthy ? t('الشغل ماشي.', 'Everything is running.') : t('محتاجين تبص.', 'Something needs you.')}</h1><p className="mt-1">{t('آخر تحديث', 'Updated')} {time(h.dataUpdatedAt, l)}</p></div>
          <ul className="pointer-events-auto grid gap-2">{d.alerts.length === 0 ? <li className="flex min-h-11 items-center gap-2 rounded-full bg-[#b9dd6a] px-5 font-semibold text-[#2b0f25]"><Icon name="check" />{t('مفيش حاجة متأخرة ولا بلاغ مفتوح.', 'Nothing is late and no report is open.')}</li> : d.alerts.map((a) => { const x = alerts[a.code]!; return <li key={a.code}><Link href={x[2]} className="flex min-h-11 items-center justify-between gap-4 rounded-full bg-[#ffb945] px-5 font-semibold text-[#2b0f25] hover:bg-[#fbf1f7]"><span><b className="font-display text-xl">{num(a.count, l)}</b> {t(x[0], x[1])}</span><Icon name="arrow" /></Link></li>; })}</ul>
        </header>
      </div>
      <div className="mb-4 flex justify-end"><Button tone="quiet" icon="settings" onClick={() => setArrange(true)}>{t('رتّب اللوحة', 'Arrange the board')}</Button></div>
      <div className="grid grid-flow-dense items-start gap-6 xl:grid-cols-2">{order.filter((x) => !kept.off.includes(x)).map((x) => <div key={x} className={wide.includes(x) ? 'xl:col-span-2' : x === 'feed' ? 'xl:row-span-2' : ''}>{body[x]()}</div>)}</div>
      <Dialog open={arrange} onClose={() => setArrange(false)} title={t('رتّب اللوحة زي ما تحب', 'Arrange the board your way')}>
        <p className="text-ink-muted">{t('اسحب عشان تغيّر الترتيب، أو استخدم الأسهم. الترتيب بيتحفظ على الجهاز ده.', 'Drag to change the order, or use the arrows. It is remembered on this device.')}</p>
        <Reorder.Group axis="y" values={order} onReorder={(o) => keep({ ...kept, order: o })} className="grid gap-2">{order.map((x, i) => { const move = (by: number): void => { const o = [...order]; o.splice(i, 1); o.splice(i + by, 0, x); keep({ ...kept, order: o }); }, on = !kept.off.includes(x); return (
          <Reorder.Item key={x} value={x} className="flex cursor-grab items-center gap-2 rounded-md bg-bg p-2 active:cursor-grabbing"><Icon name="menu" className="mx-2 size-5 shrink-0 text-ink-muted" /><label className="flex min-h-11 flex-1 items-center gap-3 font-semibold"><input type="checkbox" checked={on} onChange={() => keep({ order, off: on ? [...kept.off, x] : kept.off.filter((y) => y !== x) })} className="size-5 accent-(--aubergine)" />{title(x)}</label>
            <button type="button" disabled={i === 0} onClick={() => move(-1)} aria-label={t(`${title(x)}: لفوق`, `${title(x)}: up`)} className="grid size-11 place-items-center rounded-md hover:bg-grout disabled:opacity-30"><Icon name="arrow" className="size-5 -rotate-90 rtl:rotate-90" /></button><button type="button" disabled={i === order.length - 1} onClick={() => move(1)} aria-label={t(`${title(x)}: لتحت`, `${title(x)}: down`)} className="grid size-11 place-items-center rounded-md hover:bg-grout disabled:opacity-30"><Icon name="arrow" className="size-5 rotate-90 rtl:-rotate-90" /></button></Reorder.Item>); })}</Reorder.Group>
      </Dialog>
    </>
  );
}
