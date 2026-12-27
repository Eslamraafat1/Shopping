'use client';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button, Code, Dialog, Empty, Failed, Loading, Panel, Tag } from '@/components/ui/kit';
import { Form } from '@/components/ui/form';
import { StateLine } from '@/components/ui/state-line';
import { Table } from '@/components/ui/table';
import { describeReason, type Mismatch } from '@/engines/matching';
import { Link } from '@/i18n/navigation';
import { api, type Json } from '@/lib/api';
import { money, num, when } from '@/lib/format';
import { categoryLabel, incidentLabel, partyLabel, sizeShort, statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import type { inspectMatch } from '@/server/operations';
import { Custody, Events } from '../journey';
import type { JourneyData } from '../company/types';
import { PageHead } from '../shell';
import { List, Tabs, type Row } from './data';

const tone = (s: string): 'ok' | 'warn' | 'bad' | 'plain' => (['resolved', 'approved', 'paid', 'closed', 'verified', 'active'].includes(s) ? 'ok' : ['open', 'investigating', 'requested', 'held', 'in_review', 'new'].includes(s) ? 'warn' : ['failed', 'declined', 'suspended', 'rejected'].includes(s) ? 'bad' : 'plain');
export const Status = ({ s }: { s: string }) => { const { l } = useT(); return <Tag tone={tone(s)}>{statusLabel(s, l)}</Tag>; };

export function Shipments() {
  const { l, t } = useT(), [open, setOpen] = useState<Row<'shipments'> | null>(null);
  return (
    <>
      <PageHead title={t('كل الشحنات', 'Every shipment')} />
      <List table="shipments">{(rows) => <Table label={t('الشحنات', 'Shipments')} rows={rows} id={(r) => r.id} search={(r) => `${r.code} ${r.company}`} onRow={setOpen} empty={<Empty title={t('لسه مفيش شحنات', 'No shipments yet')} />} columns={[
        { key: 'code', head: t('الكود', 'Code'), cell: (r) => <button type="button" className="underline" onClick={() => setOpen(r)}><Code>{r.code}</Code></button> }, { key: 'co', head: t('الشركة', 'Company'), cell: (r) => r.company, sort: (r) => r.company }, { key: 'cat', head: t('النوع', 'Kind'), cell: (r) => `${categoryLabel(r.category, l)}، ${sizeShort(r.size, l)}` },
        { key: 'st', head: t('الحالة', 'State'), cell: (r) => <StateLine state={r.state} />, sort: (r) => r.state }, { key: 'due', head: t('الميعاد', 'Due'), cell: (r) => <span className="whitespace-nowrap">{when(r.deadline, l)}</span>, sort: (r) => r.deadline }, { key: 'cod', head: t('كاش', 'Cash'), end: true, cell: (r) => (r.cod ? money(r.cod, l) : '—'), sort: (r) => r.cod },
      ]} />}</List>
      <Dialog open={open !== null} onClose={() => setOpen(null)} title={open?.code ?? ''}>{open ? <Journey id={open.id} state={open.state} /> : null}</Dialog>
    </>
  );
}
function Journey({ id, state }: { id: string; state: string }) {
  const { t } = useT(), j = useApi<JourneyData>(`/shipments/${id}/journey`);
  if (j.error) return <Failed error={j.error} />;
  if (!j.data) return <Loading />;
  return <div className="grid gap-6"><StateLine state={state as never} big /><Link href={`/admin/matching?id=${id}`} className="font-semibold underline">{t('ليه المشوار ده بالذات؟', 'Why this trip?')}</Link><section><h3 className="mb-3 font-bold">{t('مين شايلها', 'Who holds it')}</h3><Custody j={j.data} /></section><section><h3 className="mb-3 font-bold">{t('السجل', 'History')}</h3><Events j={j.data} /></section></div>;
}

type Inspect = Json<Awaited<ReturnType<typeof inspectMatch>>>;
const whyNot: Record<Mismatch, [string, string]> = { prohibited: ['صنف ممنوع', 'Not allowed on the network'], blocked: ['واحد فيهم حاظر التاني', 'One side has blocked the other'], refused_before: ['اعتذر عنها قبل كده', 'Already said no to it'], no_space: ['مفيش مكان في الشنطة', 'No room in the bag'], too_heavy: ['أتقل من اللي بيشيله', 'Heavier than they carry'], not_verified: ['لسه مش موثّق', 'Not verified yet'], parcel_value: ['قيمتها أعلى من مستواه', 'Worth more than their level allows'], parcel_count: ['شايل أقصى عدد', 'Already carrying the most allowed'], cash_limit: ['الكاش هيعدّي حدّه', 'Would pass their cash limit'], wrong_way: ['ماشي في الاتجاه التاني', 'Travels the other way'], detour: ['هيزوّد عليه أكتر من حدّه', 'A longer detour than they accept'], not_ready: ['ماشي قبل ما الطرد يجهز', 'Leaves before the parcel is ready'], too_late: ['هيوصل بعد الميعاد', 'It would arrive too late'] };
export function Matching() {
  const { l, t } = useT(), wanted = useSearchParams().get('id'), [id, setId] = useState<string | null>(wanted), q = useApi<Inspect>(id ? `/admin/matching/${id}` : null);
  return (
    <>
      <PageHead title={t('ليه المشوار ده؟', 'Why this trip?')} lead={t('بنعيد حساب المحرّك على شحنة واحدة، وبنقول السبب لكل مشوار اتبصّ عليه.', 'Replays the engine for one parcel and gives the reason for every trip it looked at.')} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.25fr_1.4fr]">
        <Panel title={t('اختار شحنة', 'Choose a parcel')}><List table="shipments">{(rows) => <Table label={t('الشحنات', 'Shipments')} rows={rows.filter((r) => ['matching', 'matched', 'sealed', 'in_transit', 'ready_for_handover'].includes(r.state) || r.id === id)} id={(r) => r.id} search={(r) => `${r.code} ${r.company}`} onRow={(r) => setId(r.id)} empty={<Empty title={t('مفيش شحنات بتدوّر دلوقتي', 'No parcels are being matched')} />} columns={[{ key: 'c', head: t('الكود', 'Code'), cell: (r) => <button type="button" aria-pressed={r.id === id} onClick={() => setId(r.id)} className={r.id === id ? 'font-bold underline decoration-4 underline-offset-4' : 'underline'}><Code>{r.code}</Code></button> }, { key: 's', head: t('الحالة', 'State'), cell: (r) => <StateLine state={r.state} /> }]} />}</List></Panel>
        <Panel title={t('المشاوير اللي اتبصّ عليها', 'Trips considered')}>{!id ? <Empty title={t('اختار شحنة من الجنب', 'Choose a parcel first')} /> : q.error ? <Failed error={q.error} /> : !q.data ? <Loading /> : (
          <>
            {q.data.offers.length > 0 ? <p className="mb-4">{t('اتعرضت على: ', 'Offered to: ')}{q.data.offers.map((o) => `${o.firstName} (${statusLabel(o.status, l)})`).join(l === 'ar' ? '، ' : ', ')}</p> : null}
            {q.data.considered.length === 0 ? <Empty title={t('مفيش مشاوير في الوقت ده', 'No trips in that window')} /> : <ul className="grid gap-3">{q.data.considered.slice(0, 40).map((c, i) => <li key={i} className={`border-s-8 bg-bg p-3 ${c.fits ? 'border-ok' : 'border-grout'}`}><div className="flex flex-wrap justify-between gap-2"><b>{c.firstName}</b><span className="text-sm text-ink-muted">{when(c.departsAt, l)}{t('، مستوى ', ', level ')}{num(c.trustLevel, l)}</span></div>{c.fits ? <><p className="text-sm">{t(`يناسب، ${num(c.score * 100, l)} من ١٠٠، بيزوّد ${num(c.addedMinutes, l)} دقيقة`, `Fits, ${num(c.score * 100, l)} of 100, adds ${num(c.addedMinutes, l)} min`)}</p><p className="text-sm text-ink-muted">{c.reasons.map((r) => describeReason(r, l)).join(l === 'ar' ? '، ' : ', ')}</p></> : <p className="text-sm text-ink-muted">{whyNot[c.why][l === 'ar' ? 0 : 1]}</p>}</li>)}</ul>}
          </>)}</Panel>
      </div>
    </>
  );
}

/** The kinds the server can charge to a carrier; see faultOf in server/shipments.ts. */
const blames = (i: Row<'incidents'>): boolean => i.kind === 'lost' || i.kind === 'seal_broken' || i.signals.some((x) => (x as { code?: string }).code === 'seal_mismatch');
export function Trouble() {
  const { l, t } = useT(), [tab, setTab] = useState<'incidents' | 'claims' | 'disputes'>('incidents');
  const [inc, setInc] = useState<Row<'incidents'> | null>(null), [claim, setClaim] = useState<Row<'claims'> | null>(null), [dis, setDis] = useState<Row<'disputes'> | null>(null);
  const close = (): void => { setInc(null); setClaim(null); setDis(null); };
  const send = useAction((r: { path: string; body: object }) => api('POST', r.path, r.body), t('اتسجّل القرار', 'Decision recorded'), close);
  return (
    <>
      <PageHead title={t('بلاغات ونزاعات', 'Incidents, claims and disputes')} lead={t('أي بلاغ مفتوح بيوقف فلوس الشحنة لحد ما تقفله.', 'An open report holds the parcel’s money until you close it.')} />
      <Tabs label={t('النوع', 'Kind')} value={tab} onChange={setTab} items={[['incidents', t('بلاغات', 'Reports')], ['claims', t('تعويضات', 'Claims')], ['disputes', t('نزاعات', 'Disputes')]]} />
      {tab === 'incidents' ? <List table="incidents">{(rows) => <Table label={t('بلاغات', 'Reports')} rows={rows} id={(r) => r.id} search={(r) => `${r.code} ${r.company} ${r.details}`} empty={<Empty title={t('مفيش بلاغات', 'No reports')} />} columns={[{ key: 'k', head: t('النوع', 'Kind'), cell: (r) => <>{incidentLabel(r.kind, l)}<span className="block max-w-md text-sm font-normal text-ink-muted">{r.details ?? r.resolution}</span></> }, { key: 'c', head: t('الشحنة', 'Parcel'), cell: (r) => (r.code ? <><Code>{r.code}</Code><span className="block text-sm text-ink-muted">{r.company}</span></> : '—') }, { key: 'sev', head: t('الخطورة', 'Severity'), cell: (r) => <Tag tone={r.severity === 'high' ? 'bad' : r.severity === 'medium' ? 'warn' : 'plain'}>{{ high: t('عالية', 'High'), medium: t('متوسطة', 'Medium'), low: t('بسيطة', 'Low') }[r.severity]}</Tag>, sort: (r) => ['high', 'medium', 'low'].indexOf(r.severity) }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} />, sort: (r) => r.status }, { key: 'd', head: t('امتى', 'When'), cell: (r) => when(r.createdAt, l), sort: (r) => r.createdAt }, { key: 'a', head: '', end: true, cell: (r) => (r.status !== 'resolved' ? <Button tone="line" onClick={() => setInc(r)}>{t('احسمه', 'Decide')}</Button> : null) }]} />}</List> : null}
      {tab === 'claims' ? <List table="claims">{(rows) => <Table label={t('تعويضات', 'Claims')} rows={rows} id={(r) => r.id} search={(r) => `${r.code} ${r.company} ${r.reason}`} empty={<Empty title={t('مفيش طلبات تعويض', 'No claims')} />} columns={[{ key: 'c', head: t('الشركة', 'Company'), cell: (r) => <>{r.company}<span className="block text-sm font-normal text-ink-muted"><Code>{r.code}</Code></span></> }, { key: 'r', head: t('السبب', 'Reason'), cell: (r) => <span className="block max-w-md">{r.reason}</span> }, { key: 'a', head: t('المطلوب', 'Claimed'), end: true, cell: (r) => money(r.amount, l), sort: (r) => r.amount }, { key: 'o', head: t('اتوافق على', 'Approved'), end: true, cell: (r) => (r.approvedAmount === null ? '—' : money(r.approvedAmount, l)) }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} /> }, { key: 'x', head: '', end: true, cell: (r) => (r.status === 'open' ? <Button tone="line" onClick={() => setClaim(r)}>{t('قرّر', 'Decide')}</Button> : null) }]} />}</List> : null}
      {tab === 'disputes' ? <List table="disputes">{(rows) => <Table label={t('نزاعات', 'Disputes')} rows={rows} id={(r) => r.id} search={(r) => `${r.code} ${r.subject}`} empty={<Empty title={t('مفيش نزاعات', 'No disputes')} />} columns={[{ key: 'c', head: t('الموضوع', 'Subject'), cell: (r) => <>{r.subject}<span className="block text-sm font-normal text-ink-muted">{r.outcome}</span></> }, { key: 'p', head: t('مين فتحه', 'Opened by'), cell: (r) => partyLabel(r.openedByKind, l) }, { key: 'k', head: t('الشحنة', 'Parcel'), cell: (r) => <Code>{r.code}</Code> }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} /> }, { key: 'x', head: '', end: true, cell: (r) => (r.status !== 'closed' ? <Button tone="line" onClick={() => setDis(r)}>{t('رد واقفل', 'Answer and close')}</Button> : null) }]} />}</List> : null}
      <Dialog open={inc !== null} onClose={close} title={inc ? incidentLabel(inc.kind, l) : ''}>{inc ? <div className="grid gap-4">{inc.details ? <blockquote className="border-s-8 border-warn bg-bg p-4">{inc.details}</blockquote> : null}<Form columns={1} busy={send.isPending} submit={t('اقفل البلاغ', 'Close the report')} fields={[{ name: 'outcome', ar: 'الشحنة تعمل إيه؟', en: 'What happens to the parcel?', type: 'select', options: [['continue', t('تكمل عادي', 'It carries on')], ['return', t('ترجع للراسل', 'It goes back to the sender')]] }, { name: 'resolution', ar: 'القرار وسببه', en: 'The decision and why', type: 'area', min: 5, max: 1000 }, ...(inc.kind === 'unsafe_contents' && inc.byCommuter ? [{ name: 'reportConfirmed', ar: 'البلاغ طلع صح (نقطة ثقة للي بلّغ)', en: 'The report was right (a trust point for the reporter)', type: 'bool' as const }] : []), ...(inc.carrier && blames(inc) ? [{ name: 'atFault', ar: `الغلط من ${inc.carrier} (بينقص نقط الثقة، ويقدر يعترض)`, en: `${inc.carrier} was at fault (costs trust points; they can appeal)`, type: 'bool' as const }] : [])]} onSubmit={(v) => send.mutate({ path: `/incidents/${inc.id}/resolve`, body: v })} /></div> : null}</Dialog>
      <Dialog open={claim !== null} onClose={close} title={t('قرار التعويض', 'Decide the claim')}>{claim ? <div className="grid gap-4"><p>{claim.reason}</p><Form columns={1} busy={send.isPending} submit={t('سجّل القرار', 'Record the decision')} value={{ approvedAmount: claim.amount }} fields={[{ name: 'approvedAmount', ar: 'هنعوّضه بكام؟', en: 'Amount to pay', type: 'money', max: claim.amount / 100, hint: t('اكتب صفر عشان ترفض.', 'Enter zero to decline.') }]} onSubmit={(v) => send.mutate({ path: `/admin/claims/${claim.id}`, body: v })} /></div> : null}</Dialog>
      <Dialog open={dis !== null} onClose={close} title={t('الرد على النزاع', 'Answer the dispute')}>{dis ? <div className="grid gap-4"><p>{dis.subject}</p><Form columns={1} busy={send.isPending} submit={t('ابعت الرد واقفل', 'Send and close')} fields={[{ name: 'outcome', ar: 'الرد', en: 'Answer', type: 'area', min: 5, max: 1000 }]} onSubmit={(v) => send.mutate({ path: `/admin/disputes/${dis.id}`, body: v })} /></div> : null}</Dialog>
    </>
  );
}

type Chat = { items: { id: string; body: string; mine: boolean; at: string }[] };
export function Support() {
  const { l, t } = useT(), [id, setId] = useState<string | null>(null), c = useApi<Chat>(id ? `/conversations/${id}` : null, 15_000), [text, setText] = useState('');
  const send = useAction(() => api('POST', `/conversations/${id}`, { body: text }), undefined, () => setText(''));
  return (
    <>
      <PageHead title={t('رسايل الدعم', 'Support inbox')} />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_1.3fr]">
        <Panel><List table="support">{(rows) => rows.length === 0 ? <Empty title={t('مفيش رسايل', 'No messages')} /> : <ul className="divide-y divide-grout">{rows.map((r) => <li key={r.id}><button type="button" aria-pressed={r.id === id} onClick={() => setId(r.id)} className={`w-full px-2 py-3 text-start hover:bg-grout/30 ${r.id === id ? 'bg-grout/50' : ''}`}><b>{r.subject ?? t('من غير عنوان', 'No subject')}</b><span className="block truncate text-sm text-ink-muted">{r.last}</span><span className="text-sm text-ink-muted">{when(r.createdAt, l)}</span></button></li>)}</ul>}</List></Panel>
        <Panel>{!id ? <Empty title={t('اختار رسالة', 'Choose a conversation')} /> : c.error ? <Failed error={c.error} /> : !c.data ? <Loading /> : <><ol className="mb-5 grid gap-3">{c.data.items.map((m) => <li key={m.id} className={`max-w-[85%] rounded-md p-3 ${m.mine ? 'ms-auto bg-aubergine text-on-aubergine' : 'bg-bg'}`}>{m.body}<span className="block text-xs opacity-80">{when(m.at, l)}</span></li>)}</ol><form onSubmit={(e) => { e.preventDefault(); send.mutate(); }} className="flex gap-2"><label className="flex-1"><span className="sr-only">{t('ردّك', 'Your reply')}</span><input value={text} onChange={(e) => setText(e.target.value)} required maxLength={2000} placeholder={t('اكتب ردّك', 'Write a reply')} className="min-h-11 w-full rounded-md border-2 border-grout bg-surface px-3" /></label><Button type="submit" busy={send.isPending}>{t('ابعت', 'Send')}</Button></form></>}</Panel>
      </div>
    </>
  );
}
