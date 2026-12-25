'use client';
import { useState } from 'react';
import { Button, Code, Empty, Failed, Loading, Panel } from '@/components/ui/kit';
import { StateLine } from '@/components/ui/state-line';
import { Table } from '@/components/ui/table';
import type { Json } from '@/lib/api';
import { money, num, when } from '@/lib/format';
import { sizeShort } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useApi } from '@/lib/use-api';
import type { pointHome } from '@/server/operations';
import type { scan } from '@/server/shipments';
import { Report, StepForm } from '../me/today';
import { Scanner } from '../scanner';
import { PageHead } from '../shell';
import { usePointId } from './context';

type Home = Json<Awaited<ReturnType<typeof pointHome>>>;
type Found = Json<Awaited<ReturnType<typeof scan>>>;
const useHome = () => { const id = usePointId(); return useApi<Home>(`/points/${id}/home`); };

export function Counter() {
  const { l, t } = useT(), h = useHome(), [value, setValue] = useState<string | null>(null), [report, setReport] = useState(false);
  const found = useApi<Found>(value ? `/scan/${encodeURIComponent(value)}` : null), code = useApi<{ step: { code: string } | null }>(found.data?.next === 'show_code' ? `/shipments/${found.data.id}/code` : null);
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  const f = found.data;
  return (
    <>
      <PageHead title={t('هات الطرد', 'Bring the parcel')} lead={t('امسح البوليصة أو اكتب الكود، وإحنا نقولك تعمل إيه.', 'Scan the label or type its code, and we tell you what to do.')} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel><Scanner busy={found.isFetching} onValue={setValue} />
          {found.error ? <div className="mt-5"><Failed error={found.error} /></div> : null}
          {f ? <div className="mt-6 grid gap-5 border-t-2 border-grout pt-6"><StateLine state={f.state} big />
            {f.next === 'receive' ? <StepForm key={f.id} id={f.id} to="point" text={t('بص على الختم، واكتب رقمه والكود اللي مع اللي جايبه.', 'Check the seal, then type its number and the code the carrier shows.')} button={t('الختم سليم، على الرف', 'Seal intact, on the shelf')} />
              : f.next === 'give_recipient' ? <StepForm key={f.id} id={f.id} to="recipient" cash={f.cod} text={t('اطلب من المستلم الكود اللي في رسالته.', 'Ask the buyer for the code in their message.')} button={t('سلّمته', 'Handed over')} />
              : f.next === 'show_code' ? <div className="rounded-md bg-mango p-5 text-on-line"><p>{t('قول الكود ده للي هيكمّل بيه:', 'Tell this code to the next carrier:')}</p><output dir="ltr" className="font-mono text-5xl font-bold tracking-[0.2em]">{code.data?.step?.code ?? '······'}</output></div>
              : <p>{t('مفيش خطوة عليك في الطرد ده دلوقتي.', 'There is nothing for you to do with this parcel right now.')}</p>}
            <div className="flex gap-2"><Button tone="quiet" onClick={() => setValue(null)}>{t('طرد تاني', 'Another parcel')}</Button><Button tone="quiet" icon="alert" onClick={() => setReport(true)}>{t('بلّغ', 'Report')}</Button></div><Report id={f.id} open={report} close={() => setReport(false)} /></div> : null}
        </Panel>
        <Panel title={t('جاي في السكة', 'On the way to you')}>{h.data.arriving.length === 0 ? <Empty title={t('مفيش حاجة جاية دلوقتي', 'Nothing is coming right now')} /> : <ul className="divide-y divide-grout">{h.data.arriving.map((a) => <li key={a.id} className="flex justify-between gap-3 py-2.5"><span>{sizeShort(a.size, l)}</span><span className="text-ink-muted">{a.expectedAt ? when(a.expectedAt, l) : ''}</span></li>)}</ul>}</Panel>
      </div>
    </>
  );
}
export function Shelf() {
  const { l, t } = useT(), h = useHome();
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  return <><PageHead title={t('الرف', 'The shelf')} lead={t(`${num(h.data.shelf.length, l)} من ${num(h.data.capacity, l)} مكان`, `${num(h.data.shelf.length, l)} of ${num(h.data.capacity, l)} places used`)} />
    <div className="mb-6 grid grid-cols-10 gap-1.5" aria-hidden>{Array.from({ length: h.data.capacity }, (_, i) => <span key={i} className={`grid h-9 place-items-center rounded-sm border-b-4 border-ink ${i < h.data.shelf.length ? 'bg-mango' : 'bg-surface'}`} />)}</div>
    <Table label={t('الرف', 'Shelf')} rows={h.data.shelf} id={(r) => r.id} search={(r) => r.code} empty={<Empty title={t('الرف فاضي', 'The shelf is empty')} />} columns={[{ key: 'c', head: t('الكود', 'Code'), cell: (r) => <Code>{r.code}</Code> }, { key: 's', head: t('الحجم', 'Size'), cell: (r) => sizeShort(r.size, l) }, { key: 'st', head: t('الحالة', 'State'), cell: (r) => <StateLine state={r.state} /> }, { key: 'w', head: t('من إمتى', 'Since'), cell: (r) => when(r.since, l), sort: (r) => r.since }, { key: 'cod', head: t('كاش', 'Cash'), end: true, cell: (r) => (r.cod ? money(r.cod, l) : '—'), sort: (r) => r.cod }]} /></>;
}
export function Cash() {
  const { l, t } = useT(), h = useHome();
  if (h.error) return <Failed error={h.error} />;
  if (!h.data) return <Loading />;
  return <><PageHead title={t('الكاش والأرباح', 'Cash and earnings')} /><div className="grid gap-6 lg:grid-cols-2"><Panel line="bad"><p className="text-ink-muted">{t('كاش عندك لازم يتورّد', 'Cash to deposit')}</p><p className="font-display text-6xl font-extrabold">{money(h.data.cashHeld, l)}</p></Panel><Panel line="mango"><p className="text-ink-muted">{t('أرباحك', 'Your earnings')}</p><p className="font-display text-6xl font-extrabold">{money(h.data.earned, l)}</p></Panel></div></>;
}
