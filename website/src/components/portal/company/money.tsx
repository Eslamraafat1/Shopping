'use client';
import { useState } from 'react';
import { Form } from '@/components/ui/form';
import { Button, Code, Empty, Failed, Loading, Panel, Tag } from '@/components/ui/kit';
import { Link } from '@/i18n/navigation';
import { api, type Json } from '@/lib/api';
import { date, money, num, when } from '@/lib/format';
import { ledgerLabel, statusLabel } from '@/lib/labels';
import { leave } from '@/lib/leave';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import type { invoices, plans } from '@/db/schema';
import { useCompany } from '../context';
import { PageHead } from '../shell';
import type { Profile, Wallet as WalletData } from './types';

export function Wallet() {
  const { l, t } = useT(), c = useCompany(), w = useApi<WalletData>(`/companies/${c.id}/wallet`), [key, setKey] = useState(() => crypto.randomUUID());
  const ask = useAction((v: object) => api('POST', `/companies/${c.id}/payouts`, v, key), t('طلب التحويل وصل الحسابات', 'Payout requested'), () => setKey(crypto.randomUUID()));
  const top = useAction((v: { amount: unknown }) => api<{ url: string }>('POST', `/companies/${c.id}/payments`, { purpose: 'top_up', amount: v.amount }, key), undefined, (r) => leave(r.url));
  if (w.error) return <Failed error={w.error} />;
  if (!w.data) return <Loading />;
  const d = w.data;
  return (
    <>
      <PageHead title={t('المحفظة', 'Wallet')} />
      <div className="mb-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel line={c.base === 'carrier' ? 'pistachio' : 'sky'}><p className="text-ink-muted">{t('جاهزة للتحويل دلوقتي', 'Ready to pay out')}</p><p className="font-display text-6xl font-extrabold tabular-nums">{money(d.available, l)}</p><div className="mt-5 flex flex-wrap items-end gap-4">{d.available > 0 && c.role !== 'staff' ? <Form key={d.available} columns={1} busy={ask.isPending} submit={t('حوّلوهالي', 'Pay it out')} value={{ amount: d.available }} fields={[{ name: 'amount', ar: 'المبلغ', en: 'Amount', type: 'money', min: Math.min(1000, d.available) / 100, max: d.available / 100 }]} onSubmit={(v) => ask.mutate(v)} /> : <p className="text-ink-muted">{c.role === 'staff' ? t('صاحب الشركة بس اللي يقدر يطلب تحويل.', 'Only the owner can request a payout.') : t('مفيش رصيد جاهز للتحويل.', 'There is nothing to pay out yet.')}</p>}</div></Panel>
        <Panel><dl className="grid gap-4"><div><dt className="text-ink-muted">{t('كاش لسه مع اللي شايلين', 'Cash still with carriers')}</dt><dd className="font-display text-3xl font-bold">{money(d.withCarriers, l)}</dd></div>{d.reserved > 0 ? <div><dt className="text-ink-muted">{t('محجوز لشحن طرود مؤكدة', 'Held for shipping on confirmed parcels')}</dt><dd className="font-display text-3xl font-bold">{money(d.reserved, l)}</dd></div> : null}<div><dt className="text-ink-muted">{t('رصيدك كله', 'Your whole balance')}</dt><dd className="font-display text-3xl font-bold">{money(d.owed, l)}</dd></div></dl>{c.role !== 'staff' ? <details className="mt-5"><summary className="cursor-pointer font-semibold underline">{t('اشحن رصيد', 'Top up')}</summary><div className="mt-3"><Form columns={1} busy={top.isPending} tone="line" submit={t('روح للدفع', 'Go to payment')} fields={[{ name: 'amount', ar: 'المبلغ', en: 'Amount', type: 'money', min: 10 }]} onSubmit={(v) => top.mutate(v as { amount: unknown })} /></div></details> : null}</Panel>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title={t('كشف الحساب', 'Statement')}>{d.entries.length === 0 ? <Empty title={t('أول شحنة تتحاسب هتظهر هنا', 'Your first settled parcel will show here')} /> : <ul className="divide-y divide-grout">{d.entries.map((e) => <li key={e.id} className="flex justify-between gap-4 py-2.5"><span>{e.shipmentId ? <Link className="underline" href={`/${c.base}/shipments/${e.shipmentId}`}>{ledgerLabel(e.kind, l)}</Link> : ledgerLabel(e.kind, l)}<span className="block text-sm text-ink-muted">{when(e.createdAt, l)}</span></span><b className={`tabular-nums ${e.amount > 0 ? 'text-ok' : ''}`}>{money(e.amount, l)}</b></li>)}</ul>}</Panel>
        <Panel title={t('التحويلات', 'Payouts')}>{d.payouts.length === 0 ? <Empty title={t('ماطلبتش تحويلات لسه', 'No payouts yet')} /> : <ul className="divide-y divide-grout">{d.payouts.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 py-2.5"><span><b>{money(p.amount, l)}</b><span className="block text-sm text-ink-muted">{when(p.paidAt ?? p.createdAt, l)}</span></span><Tag tone={p.status === 'paid' ? 'ok' : p.status === 'failed' ? 'bad' : 'warn'}>{statusLabel(p.status, l)}</Tag></li>)}</ul>}</Panel>
      </div>
    </>
  );
}
type PlanRow = Json<typeof plans.$inferSelect>;
type InvoiceRow = Json<typeof invoices.$inferSelect>;
const features: Record<string, [string, string]> = { cod: ['تحصيل كاش', 'Cash collection'], branded_tracking: ['صفحة تتبع بهويتك', 'Branded tracking'], overflow: ['تغطية الزيادة', 'Overflow cover'], white_label: ['كله باسمك', 'Everything under your name'], forecast: ['توقّع الأسابيع الجاية', 'Forecast'], api: ['ربط API', 'API access'], private_network: ['شبكة خاصة', 'Private network'], branding: ['صفحة تتبع بهويتك', 'Branded tracking'], tracking: ['تتبع', 'Tracking'], import: ['رفع ملفات', 'File import'], webhooks: ['Webhooks', 'Webhooks'], analytics: ['أرقام وتحليلات', 'Analytics'], team: ['فريق', 'Team access'], priority_support: ['دعم أسرع', 'Priority support'], open_network: ['الشبكة المفتوحة', 'Open network'], stores: ['ربط المتجر', 'Shop connection'], widget: ['يوصل النهارده', 'Same-day widget'] };
export const featureLabel = (f: string, l: 'ar' | 'en'): string => features[f]?.[l === 'ar' ? 0 : 1] ?? f;
export function Plan() {
  const { l, t } = useT(), c = useCompany(), p = useApi<{ plans: PlanRow[] }>('/pricing'), i = useApi<{ items: InvoiceRow[] }>(`/companies/${c.id}/invoices`), profile = useApi<Profile>(`/companies/${c.id}`), [key] = useState(() => crypto.randomUUID());
  const pay = useAction((planId: string) => api<{ url: string | null }>('POST', `/companies/${c.id}/payments`, { purpose: 'subscription', planId }, `${key}-${planId}`), undefined, (r) => { if (r.url) leave(r.url); });
  const error = p.error ?? i.error ?? profile.error;
  if (error) return <Failed error={error} />;
  if (!p.data || !i.data || !profile.data) return <Loading />;
  const now = profile.data.plan;
  const mine = p.data.plans.filter((x) => x.audience === (c.base === 'carrier' ? 'carrier' : 'brand'));
  return (
    <>
      <PageHead title={t('الباقة والفواتير', 'Plan and invoices')} lead={now.endsAt ? t(`باقتك «${now.nameAr}» مدفوعة لحد ${date(now.endsAt, l)}. مابنسحبش فلوس لوحدنا: لو ماجددتش، ميزاتها بتقف في الميعاد ده.`, `Your ${now.nameEn} plan is paid until ${date(now.endsAt, l)}. We never charge by ourselves: if you do not renew, its features stop then.`) : t(`باقتك دلوقتي «${now.nameAr}».`, `You are on ${now.nameEn} now.`)} />
      <ul className="mb-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{mine.map((x) => <li key={x.id}><Panel line="sky" action={x.id === now.id ? <Tag tone="ok">{t('باقتك', 'Your plan')}</Tag> : undefined} title={l === 'ar' ? x.nameAr : x.nameEn} className="h-full"><p className="font-display text-4xl font-extrabold">{x.monthlyPrice ? money(x.monthlyPrice, l) : t('مجانًا', 'Free')}{x.monthlyPrice ? <span className="text-base font-normal text-ink-muted">{t(' في الشهر', ' a month')}</span> : null}</p>{x.discountBp ? <p className="mt-1">{t(`خصم ${num(x.discountBp / 100, l)}٪ على رسوم كل شحنة`, `${num(x.discountBp / 100, l)}% off the fee on every parcel`)}</p> : null}<ul className="my-4 grid gap-1">{x.features.map((f) => <li key={f} className="flex items-center gap-2"><span className="size-2 rounded-full bg-mango" />{featureLabel(f, l)}</li>)}</ul>{x.monthlyPrice && c.role !== 'staff' ? <Button tone="line" busy={pay.isPending && pay.variables === x.id} onClick={() => pay.mutate(x.id)}>{x.id === now.id ? t('جدّد شهر كمان', 'Renew for another month') : t('اشترك شهر', 'Subscribe for a month')}</Button> : null}</Panel></li>)}</ul>
      <Panel title={t('الفواتير', 'Invoices')}>{i.data.items.length === 0 ? <Empty title={t('أول فاتورة بتطلع آخر الشهر', 'Your first invoice arrives at the end of the month')} /> : <ul className="divide-y divide-grout">{i.data.items.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><Code>{x.number}</Code><span className="block text-sm text-ink-muted">{date(x.periodStart, l)} – {date(x.periodEnd, l)}</span></span><span className="flex items-center gap-4"><b>{money(x.total, l, x.currency)}</b><Tag tone={x.status === 'paid' ? 'ok' : 'warn'}>{statusLabel(x.status, l)}</Tag></span></li>)}</ul>}</Panel>
    </>
  );
}
