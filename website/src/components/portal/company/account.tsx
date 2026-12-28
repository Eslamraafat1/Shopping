'use client';
import { useState } from 'react';
import { Form } from '@/components/ui/form';
import { Button, Code, CopyButton, Dialog, Empty, Failed, Loading, Panel, Tag } from '@/components/ui/kit';
import { categories } from '@/contract/shipments';
import { Link } from '@/i18n/navigation';
import { api, type Json } from '@/lib/api';
import { num, when } from '@/lib/format';
import { categoryLabel, orderProblem, roleLabel, statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi, usePoints } from '@/lib/use-api';
import type * as C from '@/server/company';
import type { availableSeals } from '@/server/growth';
import type { listStores } from '@/server/stores';
import { useCompany } from '../context';
import { DeleteAccount, NotificationSettings } from '../account-parts';
import { PageHead } from '../shell';
import { Addresses, Papers } from './papers';
import { PlanNote } from './plan-note';
import type { Profile } from './types';

export function Team() {
  const { l, t } = useT(), c = useCompany(), q = useApi<{ items: Json<Awaited<ReturnType<typeof C.team>>> }>(`/companies/${c.id}/team`), owner = c.role !== 'staff';
  const add = useAction((v: object) => api('POST', `/companies/${c.id}/team`, v), t('لو الإيميل ليه حساب، بقى في الفريق', 'If that email has an account, it now has access')), remove = useAction((id: string) => api('DELETE', `/companies/${c.id}/team/${id}`), t('اتشال', 'Removed'));
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading />;
  return <><PageHead title={t('الفريق', 'Team')} lead={t('الموظف بيعمل شحنات ويتابعها. الفلوس والمفاتيح والهوية لصاحب الشركة بس.', 'Staff create and follow parcels. Money, keys and branding stay with the owner.')} /><div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]"><Panel><ul className="divide-y divide-grout">{q.data.items.map((m) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{m.name}</b><span className="block text-sm text-ink-muted"><Code>{m.email}</Code></span></span><span className="flex items-center gap-3"><Tag>{roleLabel(m.role, l)}</Tag>{owner && m.role === 'staff' ? <Button tone="quiet" busy={remove.isPending} onClick={() => remove.mutate(m.id)}>{t('شيله', 'Remove')}</Button> : null}</span></li>)}</ul></Panel>{owner ? <Panel title={t('ضيف موظف', 'Add someone')}><Form columns={1} busy={add.isPending} submit={t('ضيفه', 'Add')} fields={[{ name: 'email', ar: 'إيميله', en: 'Their email', type: 'email', ltr: true, hint: t('لازم يكون عامل حساب الأول.', 'They need an account first.') }]} onSubmit={(v) => add.mutate(v)} /></Panel> : null}</div></>;
}
const events = ['shipment.matched', 'shipment.picked_up', 'shipment.ready_for_handover', 'shipment.delivered', 'shipment.handover_failed', 'shipment.returned', 'shipment.incident', 'shipment.settled'];
export function Developers() {
  const { l, t } = useT(), c = useCompany(), { items: points, name } = usePoints(), [secret, setSecret] = useState<{ title: string; value: string } | null>(null), [ask, setAsk] = useState<'key' | 'hook' | 'store' | null>(null), [chosen, setChosen] = useState<string[]>(['shipment.delivered', 'shipment.handover_failed']);
  const keys = useApi<{ items: Json<Awaited<ReturnType<typeof C.listApiKeys>>> }>(`/companies/${c.id}/api-keys`), hooks = useApi<Json<Awaited<ReturnType<typeof C.listWebhooks>>>>(`/companies/${c.id}/webhooks`), stores = useApi<Json<Awaited<ReturnType<typeof listStores>>>>(`/companies/${c.id}/stores`);
  const show = (title: string, value: string): void => { setAsk(null); setSecret({ title, value }); };
  const key = useAction((v: Record<string, unknown>) => api<{ key: string }>('POST', `/companies/${c.id}/api-keys`, { name: v.name, testMode: v.mode === 'test' }), undefined, (r) => show(t('مفتاح الـ API', 'API key'), r.key));
  const hook = useAction((v: object) => api<{ secret: string }>('POST', `/companies/${c.id}/webhooks`, { ...v, events: chosen }), undefined, (r) => show(t('سر التوقيع', 'Signing secret'), r.secret));
  const store = useAction((v: object) => api<{ webhookPath: string }>('POST', `/companies/${c.id}/stores`, v), undefined, (r) => show(t('عنوان الـ webhook لمتجرك', 'Webhook address for your shop'), `${location.origin}${r.webhookPath}`));
  const del = useAction((path: string) => api('DELETE', `/companies/${c.id}/${path}`), t('اتشال', 'Removed'));
  const profile = useApi<Profile>(`/companies/${c.id}`), live = profile.data?.plan.can.api ?? true;
  const error = keys.error ?? hooks.error ?? stores.error;
  if (error) return <Failed error={error} />;
  if (!keys.data || !hooks.data || !stores.data) return <Loading />;
  return (
    <>
      <PageHead title={t('الربط والـ API', 'API and webhooks')}><a className="inline-flex min-h-11 items-center font-semibold underline" href={`/${l}/developers`}>{t('دليل المطورين', 'Developer guide')}</a></PageHead>
      {live ? null : <div className="mb-6"><PlanNote>{t('باقتك فيها التجربة بس: مفاتيح تجريبية وأحداث الطرود التجريبية. الربط الحقيقي والمتاجر محتاجين باقة فيها API.', 'Your plan covers testing only: test keys and events for test parcels. Live connections and shops need a plan with the API.')}</PlanNote></div>}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title={t('مفاتيح API', 'API keys')} action={<Button tone="line" icon="add" onClick={() => setAsk('key')}>{t('مفتاح', 'Key')}</Button>}>{keys.data.items.length === 0 ? <Empty title={t('مفيش مفاتيح', 'No keys')} /> : <ul className="divide-y divide-grout">{keys.data.items.map((k) => <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{k.name}</b> <Tag tone={k.testMode ? 'warn' : 'ok'}>{k.testMode ? t('تجريبي', 'Test') : t('حقيقي', 'Live')}</Tag><span className="block text-sm text-ink-muted"><Code>{k.prefix}…</Code> {k.lastUsedAt ? t(`آخر استخدام ${when(k.lastUsedAt, l)}`, `last used ${when(k.lastUsedAt, l)}`) : t('لسه ماتستخدمش', 'never used')}</span></span><Button tone="quiet" busy={del.isPending} onClick={() => del.mutate(`api-keys/${k.id}`)}>{t('الغيه', 'Revoke')}</Button></li>)}</ul>}</Panel>
        <Panel title={t('ربط المتجر', 'Shop connection')} action={live ? <Button tone="line" icon="add" onClick={() => setAsk('store')}>{t('متجر', 'Shop')}</Button> : undefined}>{stores.data.connections.length === 0 ? <Empty title={t('مفيش متجر مربوط', 'No shop connected')}>{t('اربط Shopify أو WooCommerce، وكل أوردر هيبقى مسودة لوحده.', 'Connect Shopify or WooCommerce and every order becomes a draft by itself.')}</Empty> : <ul className="divide-y divide-grout">{stores.data.connections.map((s) => <li key={s.id} className="flex justify-between gap-3 py-3"><Code>{s.shopDomain}</Code><Tag>{s.kind === 'shopify' ? 'Shopify' : 'WooCommerce'}</Tag></li>)}</ul>}{stores.data.orders.length ? <><h3 className="mt-5 mb-2 font-bold">{t('آخر الأوردرات', 'Latest orders')}</h3><ul className="divide-y divide-grout text-sm">{stores.data.orders.slice(0, 8).map((o) => <li key={o.id} className="py-2"><span className="flex justify-between gap-3">{o.shipmentId ? <Link className="underline" href={`/${c.base}/shipments/${o.shipmentId}`}><Code>{o.number}</Code></Link> : <Code>{o.number}</Code>}<Tag tone={o.status === 'drafted' ? 'ok' : 'warn'}>{statusLabel(o.status, l)}</Tag></span>{o.status !== 'drafted' && o.problem ? <span className="block text-ink-muted">{orderProblem(o.problem, l)}</span> : null}</li>)}</ul></> : null}</Panel>
        <Panel className="xl:col-span-2" title="Webhooks" action={<Button tone="line" icon="add" onClick={() => setAsk('hook')}>{t('عنوان', 'Address')}</Button>}>{hooks.data.items.length === 0 ? <Empty title={t('مفيش عناوين', 'No addresses')}>{t('هنبعت حدث موقّع لسيرفرك مع كل تغيير، ونعيد المحاولة لو ماردّش.', 'We send your server a signed event on every change and retry if it does not answer.')}</Empty> : <ul className="divide-y divide-grout">{hooks.data.items.map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="min-w-0"><Code>{h.url}</Code><span className="block text-sm text-ink-muted"><Code>{h.events.join(', ')}</Code></span></span><Button tone="quiet" busy={del.isPending} onClick={() => del.mutate(`webhooks/${h.id}`)}>{t('امسحه', 'Delete')}</Button></li>)}</ul>}
          {hooks.data.deliveries.length ? <><h3 className="mt-5 mb-2 font-bold">{t('آخر المحاولات', 'Latest deliveries')}</h3><ul className="divide-y divide-grout text-sm">{hooks.data.deliveries.slice(0, 12).map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-2"><Code>{d.event}</Code><span className="text-ink-muted">{when(d.createdAt, l)}</span><span>{t(`${num(d.attempts, l)} محاولة`, `${num(d.attempts, l)} tries`)} {d.responseStatus ? <Code>{d.responseStatus}</Code> : null}</span><Tag tone={d.status === 'delivered' ? 'ok' : d.status === 'failed' ? 'bad' : 'warn'}>{statusLabel(d.status, l)}</Tag></li>)}</ul></> : null}</Panel>
      </div>
      <Dialog open={ask === 'key'} onClose={() => setAsk(null)} title={t('مفتاح جديد', 'A new key')}><Form columns={1} busy={key.isPending} submit={t('اعمل المفتاح', 'Create the key')} fields={[{ name: 'name', ar: 'اسم يفكّرك بيه', en: 'A name to remember it by', max: 60 }, { name: 'mode', ar: 'النوع', en: 'Mode', type: 'select', options: [['test', t('تجريبي: مابيبعتش شحنات حقيقية', 'Test: never sends real parcels')], ...(live ? [['live', t('حقيقي', 'Live')] as const] : [])] }]} onSubmit={(v) => key.mutate(v)} /></Dialog>
      <Dialog open={ask === 'hook'} onClose={() => setAsk(null)} title={t('عنوان جديد', 'A new address')}><fieldset className="mb-4 grid gap-1"><legend className="mb-2 font-semibold">{t('الأحداث', 'Events')}</legend>{events.map((e) => <label key={e} className="flex items-center gap-3"><input type="checkbox" checked={chosen.includes(e)} onChange={() => setChosen((x) => (x.includes(e) ? x.filter((y) => y !== e) : [...x, e]))} className="size-5 accent-(--aubergine)" /><Code>{e}</Code></label>)}</fieldset><Form columns={1} busy={hook.isPending} submit={t('ضيف العنوان', 'Add the address')} fields={[{ name: 'url', ar: 'العنوان (https)', en: 'Address (https)', ltr: true, max: 500 }]} onSubmit={(v) => hook.mutate(v)} /></Dialog>
      <Dialog open={ask === 'store'} onClose={() => setAsk(null)} title={t('اربط متجرك', 'Connect your shop')}><Form columns={1} busy={store.isPending} submit={t('اربط', 'Connect')} fields={[{ name: 'kind', ar: 'المنصة', en: 'Platform', type: 'select', options: [['shopify', 'Shopify'], ['woocommerce', 'WooCommerce']] }, { name: 'shopDomain', ar: 'دومين المتجر', en: 'Shop domain', ltr: true, min: 3, max: 120 }, { name: 'secret', ar: 'سر الـ webhook', en: 'Webhook secret', ltr: true, min: 8, max: 300, hint: t('من إعدادات المتجر. بنحفظه متشفّر.', 'From your shop’s settings. We store it encrypted.') }, { name: 'originPointId', ar: 'بتسلّم فين؟', en: 'Where you hand over', type: 'select', options: points.map((p) => [p.id, name(p.id)]) }, { name: 'category', ar: 'بتبيع إيه؟', en: 'What you sell', type: 'select', options: categories.map((x) => [x, categoryLabel(x, l)]) }]} onSubmit={(v) => store.mutate(v)} /></Dialog>
      <Dialog open={secret !== null} onClose={() => setSecret(null)} title={secret?.title ?? ''}>{secret ? <div className="grid gap-4"><p>{t('انسخه دلوقتي. مش هيظهر تاني.', 'Copy it now. It will not be shown again.')}</p><output dir="ltr" className="break-all rounded-md bg-mango p-4 font-mono text-on-line">{secret.value}</output><CopyButton value={secret.value} label={t('انسخ', 'Copy')} /></div> : null}</Dialog>
    </>
  );
}
type SealStock = Json<Awaited<ReturnType<typeof availableSeals>>>;
function Seals() {
  const { l, t } = useT(), c = useCompany(), q = useApi<SealStock>(`/companies/${c.id}/seals`);
  const ask = useAction((v: object) => api('POST', `/companies/${c.id}/seals`, v), t('طلبك وصل. هنبعتلك إشعار أول ما الأختام تتصرف.', 'Request received. We will tell you when your seals are issued.'));
  if (q.error) return <Panel title={t('الأختام', 'Seals')}><Failed error={q.error} retry={() => void q.refetch()} /></Panel>;
  if (!q.data) return <Loading rows={1} />;
  const waiting = q.data.requests.some((r) => r.status === 'open');
  return (
    <Panel title={t('الأختام', 'Seals')} line={q.data.remaining < 10 ? 'bad' : 'aubergine'}>
      <p className="font-display text-4xl font-extrabold">{num(q.data.remaining, l)}</p><p className="text-ink-muted">{t('ختم مرقّم جاهز.', 'numbered seals ready.')}</p>
      <div className="mt-4">{waiting ? <p>{t('طلبك عندنا ولسه بنجهّزه.', 'We have your request and are working on it.')}</p> : <Form columns={1} tone="line" busy={ask.isPending} submit={t('اطلب أختام', 'Request seals')} value={{ quantity: 100 }} fields={[{ name: 'quantity', ar: 'محتاج كام ختم؟', en: 'How many do you need?', type: 'number', min: 10, max: 5000 }]} onSubmit={(v) => ask.mutate(v)} />}</div>
      {q.data.requests.length ? <ul className="mt-4 divide-y divide-grout">{q.data.requests.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5"><span><b>{t(`${num(r.quantity, l)} ختم`, `${num(r.quantity, l)} seals`)}</b><span className="block text-sm text-ink-muted">{r.firstNumber ? <Code>{r.firstNumber} – {r.lastNumber}</Code> : when(r.createdAt, l)}</span></span><Tag tone={r.status === 'issued' ? 'ok' : r.status === 'open' ? 'warn' : 'plain'}>{r.status === 'issued' ? t('اتصرفت', 'Issued') : r.status === 'open' ? t('بنجهّزها', 'Being prepared') : t('ماتصرفتش', 'Declined')}</Tag></li>)}</ul> : null}
    </Panel>
  );
}
export function Settings() {
  const { l, t } = useT(), c = useCompany(), q = useApi<Profile>(`/companies/${c.id}`), save = useAction((v: object) => api('PATCH', `/companies/${c.id}`, v), t('اتحفظ', 'Saved'));
  const [text, setText] = useState(''), help = useAction(() => api('POST', '/conversations', { kind: 'support', subject: c.name, body: text }), t('رسالتك وصلت الدعم', 'Support has your message'), () => setText(''));
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading />;
  return (
    <>
      <PageHead title={t('الإعدادات', 'Settings')}><Tag tone={q.data.status === 'verified' ? 'ok' : 'warn'}>{statusLabel(q.data.status, l)}</Tag></PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title={t('بيانات الشركة', 'Company details')}>{c.role === 'staff' ? <p className="text-ink-muted">{t('صاحب الشركة بس اللي يقدر يعدّل.', 'Only the owner can change these.')}</p> : <Form key={q.dataUpdatedAt} columns={1} busy={save.isPending} submit={t('احفظ', 'Save')} value={{ ...q.data, industry: q.data.industry ?? '' }} fields={[{ name: 'name', ar: 'اسم الشركة', en: 'Company name', max: 80 }, { name: 'industry', ar: 'المجال', en: 'Industry', type: 'select', optional: true, options: [['', t('مش محدد', 'Not set')], ...categories.map((x) => [x, categoryLabel(x, l)] as const)] }, { name: 'phone', ar: 'رقم للتواصل', en: 'Contact phone', type: 'tel', optional: true, ltr: true }]} onSubmit={(v) => save.mutate(v)} />}</Panel>
        <div className="grid gap-6"><Seals />
          <Panel title={t('كلّم الدعم', 'Write to support')}><form onSubmit={(e) => { e.preventDefault(); help.mutate(); }} className="grid gap-3"><textarea aria-label={t('رسالتك', 'Your message')} required maxLength={2000} rows={3} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-md border-2 border-grout bg-surface p-3" /><Button type="submit" className="justify-self-start" busy={help.isPending}>{t('ابعت', 'Send')}</Button></form></Panel></div>
        {c.role === 'staff' ? null : <Papers verified={q.data.status === 'verified'} />}
        <Addresses />
        <NotificationSettings />
        <DeleteAccount first={t('لو إنت آخر حد مسؤول عن الشركة، هي كمان بتتقفل: خلّص طرودها واسحب رصيدها كله الأول، حتى لو أقل من ١٠ جنيه.', 'If you are the last person in charge of the company, it closes too: finish its parcels and take out its whole balance first, even if it is under EGP 10.')} />
      </div>
    </>
  );
}
