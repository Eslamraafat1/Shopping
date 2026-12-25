'use client';
import { useState } from 'react';
import { Form, type FieldDef } from '@/components/ui/form';
import { Button, Code, Dialog, Empty, Failed, Loading, Panel } from '@/components/ui/kit';
import { Table } from '@/components/ui/table';
import type { PricingRule } from '@/engines/pricing';
import { api, type Json } from '@/lib/api';
import { day, money, num, when } from '@/lib/format';
import { ledgerLabel, modeLabel, partyLabel, sizeShort, statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import type { previewPricing } from '@/server/operations';
import { PageHead } from '../shell';
import { List, Tabs, useList, type Row } from './data';
import { Status } from './operations';

type Preview = Json<Awaited<ReturnType<typeof previewPricing>>>;
const flat = (r: PricingRule): Record<string, unknown> => ({ ...r, ...Object.fromEntries(Object.entries(r.base).map(([k, v]) => [`base_${k}`, v])), ...Object.fromEntries(Object.entries(r.modeSurchargeBp).map(([k, v]) => [`mode_${k}`, v])) });
function build(v: Record<string, unknown>, id: string): PricingRule {
  const n = (k: string): number => Number(v[k]);
  return { id, base: { S: n('base_S'), M: n('base_M'), L: n('base_L') }, perKm: n('perKm'), freeKm: n('freeKm'), platformFee: n('platformFee'), pointFee: n('pointFee'), minPayout: n('minPayout'), minMargin: n('minMargin'), modeSurchargeBp: { route: n('mode_route'), on_demand: n('mode_on_demand'), full_time: n('mode_full_time') }, codFeeBp: n('codFeeBp') };
}
export function Pricing() {
  const { l, t } = useT(), q = useList('pricing'), [next, setNext] = useState<PricingRule | null>(null), [name, setName] = useState('');
  const [seen, setSeen] = useState<Preview | null>(null);
  const preview = useAction(async (r: PricingRule) => { const p = await api<Preview>('POST', '/admin/pricing/preview', r); setNext(r); setSeen(p); });
  const activate = useAction(() => api('POST', '/admin/pricing', { name, config: next }), t('الأسعار الجديدة اشتغلت على الشحنات الجديدة بس', 'The new prices apply to new parcels only'), () => { setNext(null); setSeen(null); setName(''); });
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading />;
  const now = q.data.items.find((r) => r.active) ?? q.data.items[0]!;
  const fields: FieldDef[] = [
    ...(['S', 'M', 'L'] as const).map((s): FieldDef => ({ name: `base_${s}`, ar: `للي شايلها: ${sizeShort(s, 'ar')}`, en: `Base pay, ${sizeShort(s, 'en').toLowerCase()}`, type: 'money' })),
    { name: 'perKm', ar: 'لكل كيلو زيادة', en: 'Each extra km', type: 'money' }, { name: 'freeKm', ar: 'أول كام كيلو من غير زيادة', en: 'Distance included (km)', type: 'number', max: 100 }, { name: 'minPayout', ar: 'أقل أجر للي شايلها', en: 'Lowest payout', type: 'money' },
    { name: 'platformFee', ar: 'رسوم المنصة على الشحنة', en: 'Platform fee per parcel', type: 'money' }, { name: 'minMargin', ar: 'أقل هامش للمنصة', en: 'Lowest margin', type: 'money' }, { name: 'pointFee', ar: 'للمحل الشريك', en: 'Partner shop fee', type: 'money' },
    ...(['route', 'on_demand', 'full_time'] as const).map((m): FieldDef => ({ name: `mode_${m}`, ar: `زيادة «${modeLabel(m, 'ar')}» ٪`, en: `${modeLabel(m, 'en')} surcharge %`, type: 'percent' })), { name: 'codFeeBp', ar: 'رسوم تحصيل الكاش ٪', en: 'Cash collection fee %', type: 'percent' },
  ];
  const lines = [['companyPrice', t('الشركات تدفع', 'Companies pay')], ['commuterPayout', t('الناس تاخد', 'Commuters earn')], ['platformFee', t('المنصة تاخد', 'The platform keeps')]] as const;
  return (
    <>
      <PageHead title={t('الأسعار والعمولة', 'Pricing and commission')} lead={t('أي تغيير بيتجرّب الأول على آخر ٢٠٠ شحنة. الشحنات القديمة سعرها ثابت.', 'Every change is tried on the last 200 parcels first. Existing parcels keep their price.')} />
      <div className="grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title={now.name} line="aubergine"><Form key={now.id} columns={3} value={flat(now.config)} fields={fields} submit={t('شوف الفرق', 'Compare before and after')} tone="line" busy={preview.isPending} onSubmit={(v) => preview.mutate(build(v, now.config.id))} /></Panel>
        <div className="grid gap-6">
          <Panel title={t('قبل وبعد', 'Before and after')} line="mango">{!seen ? <Empty title={t('غيّر رقم ودوس «شوف الفرق»', 'Change a number, then compare')} /> : seen.sample === 0 ? <Empty title={t('مفيش شحنات نجرّب عليها', 'No parcels to try it on')} /> : <>
            <table className="w-full tabular-nums"><caption className="mb-3 text-start text-ink-muted">{t(`على آخر ${num(seen.sample, l)} شحنة`, `Over the last ${num(seen.sample, l)} parcels`)}</caption><thead><tr className="text-sm text-ink-muted"><th className="text-start font-semibold" /><th className="text-end font-semibold">{t('دلوقتي', 'Now')}</th><th className="text-end font-semibold">{t('بعد', 'After')}</th></tr></thead><tbody>{lines.map(([k, x]) => <tr key={k} className="border-t border-grout"><th scope="row" className="py-2.5 text-start font-normal">{x}</th><td className="text-end">{money(seen.before[k], l)}</td><td className="text-end font-bold">{money(seen.after[k], l)}</td></tr>)}</tbody></table>
            {seen.warnings > 0 ? <p className="mt-3 text-warn">{t(`${num(seen.warnings, l)} شحنة هتنزل عن أقل أجر أو أقل هامش.`, `${num(seen.warnings, l)} parcels fall below the lowest payout or margin.`)}</p> : null}
            <form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); activate.mutate(); }}><label className="grid flex-1 gap-1.5"><span className="font-semibold">{t('اسم للنسخة دي', 'Name this version')}</span><input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="min-h-11 rounded-md border-2 border-grout bg-surface px-3" /></label><Button type="submit" busy={activate.isPending}>{t('شغّل الأسعار', 'Activate')}</Button></form></>}</Panel>
          <Panel title={t('النسخ اللي فاتت', 'Earlier versions')}><ul className="divide-y divide-grout">{q.data.items.map((r) => <li key={r.id} className="flex justify-between gap-3 py-2"><span>{r.name}</span><span className="text-ink-muted">{r.active ? t('شغالة', 'Active') : day(r.createdAt, l)}</span></li>)}</ul></Panel>
        </div>
      </div>
    </>
  );
}
export function Cash() {
  const { l, t } = useT(), [picked, setPicked] = useState<string[]>([]), [key, setKey] = useState(() => crypto.randomUUID());
  const confirm = useAction((ids: string[]) => api('POST', '/cash/deposits', { shipmentIds: ids }, key), t('الكاش اتورّد والشحنات اتحاسبت', 'Cash recorded and parcels settled'), () => { setPicked([]); setKey(crypto.randomUUID()); });
  return (
    <>
      <PageHead title={t('الكاش', 'Cash')} lead={t('أكّد بس لما الفلوس توصل فعلًا. التأكيد بيحاسب الشركة واللي شايل في نفس اللحظة.', 'Confirm only once the money has really arrived. Confirming settles the company and the commuter at the same moment.')} />
      <List table="cash">{(rows) => { const held = rows.filter((r) => r.status === 'held'), sum = held.filter((r) => picked.includes(r.shipmentId)).reduce((s, r) => s + r.amount, 0); return <>
        <div className="mb-5 flex flex-wrap items-center gap-4 rounded-md bg-mango p-4 text-on-line"><p className="text-lg">{t('لسه مع الناس: ', 'Still with people: ')}<b className="font-display text-2xl">{money(held.reduce((s, r) => s + r.amount, 0), l)}</b></p><Button className="ms-auto bg-on-line! text-white!" disabled={picked.length === 0} busy={confirm.isPending} onClick={() => confirm.mutate(picked)}>{picked.length ? t(`أكّد وصول ${money(sum, l)}`, `Confirm ${money(sum, l)} arrived`) : t('علّم على اللي وصل', 'Tick what has arrived')}</Button></div>
        <Table label={t('الكاش', 'Cash')} rows={rows} id={(r) => r.id} search={(r) => `${r.code} ${r.company} ${r.holder}`} empty={<Empty title={t('لسه مفيش كاش', 'No cash yet')} />} columns={[{ key: 'p', head: t('وصل', 'Arrived'), cell: (r) => (r.status === 'held' ? <input type="checkbox" aria-label={t(`علّم ${r.code}`, `Tick ${r.code}`)} checked={picked.includes(r.shipmentId)} onChange={() => setPicked((x) => (x.includes(r.shipmentId) ? x.filter((y) => y !== r.shipmentId) : [...x, r.shipmentId]))} className="size-6 accent-(--aubergine)" /> : null) }, { key: 'c', head: t('الشحنة', 'Parcel'), cell: (r) => <><Code>{r.code}</Code><span className="block text-sm text-ink-muted">{r.company}</span></> }, { key: 'h', head: t('مع مين', 'Held by'), cell: (r) => <>{r.holder}<span className="block text-sm text-ink-muted">{partyLabel(r.holderKind, l)}</span></>, sort: (r) => r.holder }, { key: 'd', head: t('اتحصّل', 'Collected'), cell: (r) => when(r.collectedAt, l), sort: (r) => r.collectedAt }, { key: 'a', head: t('المبلغ', 'Amount'), end: true, cell: (r) => money(r.amount, l), sort: (r) => r.amount }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} />, sort: (r) => r.status }]} /></>; }}</List>
    </>
  );
}
export function Payouts() {
  const { l, t } = useT(), [one, setOne] = useState<Row<'payouts'> | null>(null);
  const send = useAction((v: { result: unknown; providerRef: unknown }) => api('POST', `/admin/payouts/${one!.id}`, { result: v.result, ...(v.providerRef ? { providerRef: v.providerRef } : {}) }), t('اتسجّل', 'Recorded'), () => setOne(null));
  return (
    <>
      <PageHead title={t('التحويلات', 'Payouts')} lead={t('حوّل الفلوس برّه الأول، وبعدين سجّل النتيجة هنا. لو فشل، المبلغ بيرجع لرصيد صاحبه.', 'Send the money first, then record the result here. A failed payout returns to its owner’s balance.')} />
      <List table="payouts">{(rows) => <Table label={t('التحويلات', 'Payouts')} rows={rows} id={(r) => r.id} search={(r) => `${r.to} ${statusLabel(r.status, l)} ${r.providerRef ?? ''}`} empty={<Empty title={t('مفيش تحويلات مطلوبة', 'No payouts requested')} />} columns={[{ key: 'k', head: t('لمين', 'To'), cell: (r) => <>{r.to}<span className="block text-sm font-normal text-ink-muted">{partyLabel(r.kind, l)}</span></>, sort: (r) => r.to }, { key: 'a', head: t('المبلغ', 'Amount'), end: true, cell: (r) => money(r.amount, l), sort: (r) => r.amount }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} />, sort: (r) => r.status }, { key: 'd', head: t('اتطلب', 'Requested'), cell: (r) => when(r.createdAt, l), sort: (r) => r.createdAt }, { key: 'r', head: t('المرجع', 'Reference'), cell: (r) => (r.providerRef ? <Code>{r.providerRef}</Code> : '—') }, { key: 'x', head: '', end: true, cell: (r) => (['requested', 'processing'].includes(r.status) ? <Button tone="line" onClick={() => setOne(r)}>{t('سجّل النتيجة', 'Record result')}</Button> : null) }]} />}</List>
      <Dialog open={one !== null} onClose={() => setOne(null)} title={one ? `${one.to}: ${money(one.amount, l)}` : ''}>{one ? <Form columns={1} busy={send.isPending} submit={t('سجّل', 'Record')} fields={[{ name: 'result', ar: 'حصل إيه؟', en: 'What happened?', type: 'select', options: [['paid', t('الفلوس وصلت', 'The money was sent')], ['failed', t('التحويل فشل', 'The transfer failed')]] }, { name: 'providerRef', ar: 'رقم العملية', en: 'Transfer reference', optional: true, max: 100, ltr: true }]} onSubmit={(v) => send.mutate(v as { result: unknown; providerRef: unknown })} /> : null}</Dialog>
    </>
  );
}
export function Ledger() {
  const { l, t } = useT(), [tab, setTab] = useState<'balances' | 'entries'>('balances');
  return (
    <>
      <PageHead title={t('دفتر الحسابات', 'The ledger')} lead={t('كل حركة ليها طرفين ومجموعهم صفر، ومفيش حاجة بتتمسح. التصحيح بيتعمل بحركة عكسية.', 'Every movement has two sides that add up to zero, and nothing is ever erased. Corrections are reversing entries.')} />
      <Tabs label={t('عرض', 'View')} value={tab} onChange={setTab} items={[['balances', t('الأرصدة', 'Balances')], ['entries', t('الحركات', 'Entries')]]} />
      {tab === 'balances' ? <List table="balances">{(rows) => { const total = rows.reduce((s, r) => s + Number(r.balance), 0); return <><p role="status" className={`mb-4 border-s-8 bg-surface p-4 font-semibold ${total === 0 ? 'border-ok' : 'border-bad'}`}>{total === 0 ? t('الدفتر متوازن: مجموع كل الأرصدة صفر.', 'The books balance: every account adds up to zero.') : t(`فيه فرق ${money(total, l)}. كلّم المطوّر.`, `There is a difference of ${money(total, l)}. Call the developer.`)}</p><Table label={t('الأرصدة', 'Balances')} rows={rows} id={(r) => r.account} search={(r) => r.account} empty={<Empty title={t('مفيش حسابات', 'No accounts')} />} columns={[{ key: 'a', head: t('الحساب', 'Account'), cell: (r) => <Code>{r.account}</Code>, sort: (r) => r.account }, { key: 'b', head: t('الرصيد', 'Balance'), end: true, cell: (r) => money(Number(r.balance), l), sort: (r) => Number(r.balance) }]} /></>; }}</List>
        : <List table="ledger">{(rows) => <Table label={t('الحركات', 'Entries')} rows={rows} id={(r) => r.id} search={(r) => `${r.accountKey} ${ledgerLabel(r.kind, l)}`} empty={<Empty title={t('مفيش حركات', 'No entries')} />} columns={[{ key: 'k', head: t('الحركة', 'Movement'), cell: (r) => ledgerLabel(r.kind, l), sort: (r) => r.kind }, { key: 'a', head: t('الحساب', 'Account'), cell: (r) => <Code>{r.accountKey}</Code>, sort: (r) => r.accountKey }, { key: 'm', head: t('المبلغ', 'Amount'), end: true, cell: (r) => money(r.amount, l), sort: (r) => r.amount }, { key: 'd', head: t('امتى', 'When'), cell: (r) => when(r.createdAt, l), sort: (r) => r.createdAt }]} />}</List>}
    </>
  );
}
type Plan = { parcelsPerDay: number; averageFee: number; operatingDays: number };
export function Growth() {
  const q = useApi<{ growth?: Plan }>('/admin/settings');
  return q.error ? <Failed error={q.error} /> : !q.data ? <Loading /> : <Simulator start={q.data.growth ?? { parcelsPerDay: 3000, averageFee: 1000, operatingDays: 30 }} />;
}
function Simulator({ start }: { start: Plan }) {
  const { l, t } = useT(), [p, set] = useState(start), save = useAction(() => api('PUT', '/admin/settings/growth', p), t('الافتراضات اتحفظت', 'Assumptions saved'));
  const month = p.parcelsPerDay * p.averageFee * p.operatingDays;
  const rows = [['parcelsPerDay', t('شحنات مكتملة في اليوم', 'Completed parcels a day'), 0, 10_000, 50, num(p.parcelsPerDay, l)], ['averageFee', t('متوسط رسوم المنصة', 'Average platform fee'), 0, 5000, 50, money(p.averageFee, l)], ['operatingDays', t('أيام شغل في الشهر', 'Working days a month'), 1, 31, 1, num(p.operatingDays, l)]] as const;
  const ladder = [0.1, 0.25, 0.5, 1, 1.5].map((x) => Math.round(p.parcelsPerDay * x));
  return (
    <>
      <PageHead title={t('محاكي النمو', 'Growth simulator')} lead={t('محاكاة مبنية على أرقام إنت بتكتبها، مش توقّع ولا وعد. ولوحة الإدارة بس بتشوفها.', 'A simulation from numbers you enter, not a forecast or a promise. Only this dashboard shows it.')} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Panel title={t('الافتراضات', 'Assumptions')}><div className="grid gap-6">{rows.map(([k, name, min, max, step, shown]) => <label key={k} className="grid gap-2"><span className="flex justify-between gap-4"><span className="font-semibold">{name}</span><output className="font-display text-xl font-bold">{shown}</output></span><input type="range" min={min} max={max} step={step} value={p[k]} onChange={(e) => set({ ...p, [k]: Number(e.target.value) })} className="w-full accent-(--aubergine)" /></label>)}</div><Button className="mt-6" tone="line" busy={save.isPending} onClick={() => save.mutate()}>{t('احفظ الافتراضات', 'Save the assumptions')}</Button></Panel>
        <Panel line="mango"><p className="font-semibold">{t('محاكاة: إيراد في الشهر', 'Simulation: revenue a month')}</p><p className="my-2 font-display text-5xl font-extrabold tabular-nums md:text-6xl" aria-live="polite">{money(month, l)}</p><p className="text-lg">{num(p.parcelsPerDay, l)} × {money(p.averageFee, l)} × {t(`${num(p.operatingDays, l)} يوم`, `${num(p.operatingDays, l)} days`)}</p><p className="mt-2 text-ink-muted">{t('ده إيراد مش ربح: قبل المرتبات والتسويق والتعويضات والضرايب والاستضافة.', 'This is revenue, not profit: before salaries, marketing, claims, tax and hosting.')}</p>
          <table className="mt-6 w-full tabular-nums"><thead><tr className="text-sm text-ink-muted"><th className="text-start font-semibold">{t('لو وصلنا يوميًا', 'If a day reaches')}</th><th className="text-end font-semibold">{t('إيراد الشهر', 'Revenue a month')}</th></tr></thead><tbody>{ladder.map((n, i) => <tr key={i} className="border-t border-grout"><td className="py-2">{t(`${num(n, l)} شحنة`, `${num(n, l)} parcels`)}</td><td className="text-end font-bold">{money(n * p.averageFee * p.operatingDays, l)}</td></tr>)}</tbody></table></Panel>
      </div>
    </>
  );
}
