'use client';
import { useState } from 'react';
import { Form } from '@/components/ui/form';
import { Button, Code, Dialog, Empty, Failed, Loading, Panel } from '@/components/ui/kit';
import { Table } from '@/components/ui/table';
import { api, ApiError } from '@/lib/api';
import { day, num, percent, when } from '@/lib/format';
import { categoryLabel, roleLabel, statusLabel, trustReason } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PrivatePhoto } from '../journey';
import { PageHead } from '../shell';
import { paperNames } from '../company/papers';
import { List, Tabs, useList, type Row } from './data';
import { Status } from './operations';

const docNames: Record<string, [string, string]> = { national_id_front: ['وش البطاقة', 'ID, front'], national_id_back: ['ضهر البطاقة', 'ID, back'], passport: ['جواز السفر', 'Passport'], selfie: ['صورة شخصية', 'Selfie'], student_card: ['كارنيه الجامعة', 'Student card'] };
export function Commuters() {
  const { l, t } = useT(), [tab, setTab] = useState<'people' | 'appeals'>('people'), [one, setOne] = useState<Row<'commuters'> | null>(null);
  const appeal = useAction((r: { id: string; accept: boolean }) => api('POST', `/admin/appeals/${r.id}`, { accept: r.accept }), t('اتسجّل القرار', 'Decision recorded'));
  return (
    <>
      <PageHead title={t('الماشيين بالمرّة', 'Commuters')} lead={t('المستوى بيتحسب من التوثيق والتسليم بس. ممنوع أي حكم على الشكل أو السكن أو النوع.', 'Levels come only from verification and deliveries. Never judge by photo, area or gender.')} />
      <Tabs label={t('عرض', 'View')} value={tab} onChange={setTab} items={[['people', t('الناس', 'People')], ['appeals', t('اعتراضات', 'Appeals')]]} />
      {tab === 'people' ? <List table="commuters">{(rows) => <Table label={t('الماشيين', 'Commuters')} rows={[...rows].sort((a, b) => Number(b.status === 'in_review') - Number(a.status === 'in_review'))} id={(r) => r.id} search={(r) => `${r.firstName} ${statusLabel(r.status, l)}`} empty={<Empty title={t('لسه محدش قدّم', 'Nobody has applied yet')} />} columns={[{ key: 'n', head: t('الاسم الأول', 'First name'), cell: (r) => r.firstName, sort: (r) => r.firstName }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} />, sort: (r) => r.status }, { key: 'd', head: t('مستندات', 'Documents'), end: true, cell: (r) => num(r.documents, l) }, { key: 'r', head: t('الالتزام', 'Reliability'), end: true, cell: (r) => percent(r.reliabilityBp, l), sort: (r) => r.reliabilityBp }, { key: 'c', head: t('انضم', 'Joined'), cell: (r) => day(r.createdAt, l), sort: (r) => r.createdAt }, { key: 'a', head: '', end: true, cell: (r) => <Button tone="line" onClick={() => setOne(r)}>{r.status === 'in_review' ? t('راجعه', 'Review') : t('افتح', 'Open')}</Button> }]} />}</List>
        : <List table="appeals">{(rows) => rows.length === 0 ? <Panel><Empty title={t('مفيش اعتراضات', 'No appeals')} /></Panel> : <ul className="grid gap-4 lg:grid-cols-2">{rows.map((r) => <li key={r.id}><Panel title={r.firstName} action={<Status s={r.appealStatus!} />}><p className="text-ink-muted">{trustReason(r.reason, l)}</p><blockquote className="my-3 border-s-8 border-mango bg-bg p-3">{r.appealText}</blockquote>{r.appealStatus === 'open' ? <div className="flex gap-2"><Button busy={appeal.isPending} onClick={() => appeal.mutate({ id: r.id, accept: true })}>{t('عنده حق، شيل الأثر', 'Accept and undo it')}</Button><Button tone="line" busy={appeal.isPending} onClick={() => appeal.mutate({ id: r.id, accept: false })}>{t('خليه زي ما هو', 'Keep it')}</Button></div> : null}</Panel></li>)}</ul>}</List>}
      <Dialog open={one !== null} onClose={() => setOne(null)} title={one?.firstName ?? ''}>{one ? <Review one={one} close={() => setOne(null)} /> : null}</Dialog>
    </>
  );
}
function Review({ one, close }: { one: Row<'commuters'>; close: () => void }) {
  const { l, t } = useT(), q = useApi<{ items: Row<'documents'>[] }>(`/admin/lists/documents?q=${one.id}`), [seen, setSeen] = useState<string[]>([]);
  const send = useAction((v: object) => api('POST', `/admin/commuters/${one.id}/review`, v), t('اتسجّل القرار ووصله إشعار', 'Recorded; they have been told'), close);
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading rows={1} />;
  return (
    <div className="grid gap-5">
      <p className="text-ink-muted">{t('كل صورة بتفتحها بتتسجل باسمك.', 'Every picture you open is recorded under your name.')}</p>
      {q.data.items.length === 0 ? <Empty title={t('مارفعش مستندات لسه', 'No documents uploaded yet')} /> : <ul className="grid gap-4 sm:grid-cols-2">{q.data.items.map((d) => <li key={d.id}><p className="mb-1.5 font-semibold">{docNames[d.kind]?.[l === 'ar' ? 0 : 1]} · {statusLabel(d.status, l)}</p>{seen.includes(d.id) ? <PrivatePhoto src={`/api/identity/${d.id}`} alt={docNames[d.kind]?.[l === 'ar' ? 0 : 1] ?? ''} /> : <Button tone="line" icon="lock" className="h-32 w-full" onClick={() => setSeen((s) => [...s, d.id])}>{t('افتح الصورة', 'Open the picture')}</Button>}{d.deleteAfter ? <p className="mt-1 text-sm text-ink-muted">{t('بتتمسح ', 'Deleted on ')}{day(d.deleteAfter, l)}</p> : null}</li>)}</ul>}
      {one.status === 'in_review' ? <Form columns={1} busy={send.isPending} submit={t('سجّل القرار', 'Record the decision')} fields={[{ name: 'decision', ar: 'القرار', en: 'Decision', type: 'select', options: [['verified', t('موثّق', 'Verified')], ['rejected', t('مرفوض، ويقدر يقدّم تاني', 'Rejected, may apply again')]] }, { name: 'note', ar: 'ملاحظة ليه', en: 'Note to them', optional: true, max: 500, wide: true }]} onSubmit={(v) => send.mutate({ decision: v.decision, ...(v.note ? { note: v.note } : {}) })} /> : null}
    </div>
  );
}
/** Companies ask from their settings; the numbers are made here. Hidden from finance, who cannot issue them. */
function SealRequests() {
  const { l, t } = useT(), q = useList('seal-requests'), [one, setOne] = useState<Row<'seal-requests'> | null>(null);
  const answer = useAction((quantity: number) => api<{ status: string }>('POST', `/admin/seal-requests/${one!.id}`, { quantity }), (r) => (r.status === 'issued' ? t('الأختام اتصرفت والشركة وصلها إشعار', 'Seals issued and the company told') : t('اترفض والشركة وصلها إشعار', 'Declined and the company told')), () => setOne(null));
  const open = (q.data?.items ?? []).filter((r) => r.status === 'open');
  if (open.length === 0) return null;
  return (
    <>
      <Panel title={t('طلبات أختام', 'Seal requests')} line="mango" className="mb-6"><ul className="divide-y divide-grout">{open.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{r.company}</b> <Status s={r.companyStatus} /><span className="block text-sm text-ink-muted">{t(`${num(r.quantity, l)} ختم`, `${num(r.quantity, l)} seals`)}{t('، ', ', ')}{when(r.createdAt, l)}</span></span><Button onClick={() => setOne(r)}>{t('رد', 'Answer')}</Button></li>)}</ul></Panel>
      <Dialog open={one !== null} onClose={() => setOne(null)} title={one?.company ?? ''}>{one ? <div className="grid gap-4"><Form columns={1} busy={answer.isPending} submit={t('اصرفها', 'Issue them')} value={{ quantity: one.quantity }} fields={[{ name: 'quantity', ar: 'هنصرف كام؟', en: 'How many to issue', type: 'number', min: 1, max: 5000 }]} onSubmit={(v) => answer.mutate(Number(v.quantity))} /><Button tone="bad" className="justify-self-start" busy={answer.isPending} onClick={() => answer.mutate(0)}>{t('ارفض الطلب', 'Decline')}</Button></div> : null}</Dialog>
    </>
  );
}
function CompanyPapers({ id }: { id: string }) {
  const { l, t } = useT(), q = useApi<{ items: Row<'papers'>[] }>(`/admin/lists/papers?q=${id}`), [seen, setSeen] = useState<string[]>([]);
  if (q.error instanceof ApiError && q.error.code === 'forbidden') return <p className="text-ink-muted">{t('الأوراق بيفتحها الدعم والمدير بس.', 'Only support and administrators open the papers.')}</p>;
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading rows={1} />;
  if (q.data.items.length === 0) return <p className="text-ink-muted">{t('مفيش أوراق مرفوعة. الشركة بترفعها من الإعدادات.', 'No papers here. The company uploads them in its settings.')}</p>;
  return <div><p className="mb-3 text-ink-muted">{t('كل صورة بتفتحها بتتسجل باسمك.', 'Every picture you open is recorded under your name.')}</p><ul className="grid gap-4 sm:grid-cols-2">{q.data.items.map((d) => { const label = paperNames[d.kind][l === 'ar' ? 0 : 1]; return <li key={d.id}><p className="mb-1.5 font-semibold">{label} · {statusLabel(d.status, l)}</p>{seen.includes(d.id) ? <PrivatePhoto src={`/api/company-papers/${d.id}`} alt={label} /> : <Button tone="line" icon="lock" className="h-32 w-full" onClick={() => setSeen((s) => [...s, d.id])}>{t('افتح الصورة', 'Open the picture')}</Button>}<p className="mt-1 text-sm text-ink-muted">{t('بتتمسح ', 'Deleted on ')}{day(d.deleteAfter, l)}</p></li>; })}</ul></div>;
}
export function Companies() {
  const { l, t } = useT(), [one, setOne] = useState<Row<'companies'> | null>(null), [key, setKey] = useState(() => crypto.randomUUID());
  const status = useAction((s: string) => api('POST', `/admin/companies/${one!.id}/status`, { status: s }), t('اتغيّرت الحالة', 'Status changed'), () => setOne(null));
  const seals = useAction((v: object) => api('POST', `/admin/companies/${one!.id}/seals`, v, key), t('الأختام اتصرفت', 'Seals issued'), () => { setKey(crypto.randomUUID()); setOne(null); });
  return (
    <>
      <PageHead title={t('الشركات', 'Companies')} />
      <SealRequests />
      <List table="companies">{(rows) => <Table label={t('الشركات', 'Companies')} rows={rows} id={(r) => r.id} search={(r) => r.name} onRow={setOne} empty={<Empty title={t('لسه مفيش شركات', 'No companies yet')} />} columns={[{ key: 'n', head: t('الشركة', 'Company'), cell: (r) => <button type="button" onClick={() => setOne(r)} className="text-start underline">{r.name}</button>, sort: (r) => r.name }, { key: 'k', head: t('النوع', 'Kind'), cell: (r) => (r.kind === 'carrier' ? t('شركة شحن', 'Shipping company') : r.industry ? categoryLabel(r.industry, l) : t('براند', 'Brand')), sort: (r) => r.kind }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} />, sort: (r) => r.status }, { key: 'd', head: t('أوراق', 'Papers'), end: true, cell: (r) => num(r.papers, l), sort: (r) => r.papers }, { key: 'p', head: t('شحنات', 'Parcels'), end: true, cell: (r) => num(r.parcels, l), sort: (r) => r.parcels }, { key: 'c', head: t('انضمت', 'Joined'), cell: (r) => day(r.createdAt, l), sort: (r) => r.createdAt }]} />}</List>
      <Dialog open={one !== null} onClose={() => setOne(null)} title={one?.name ?? ''}>{one ? <div className="grid gap-6"><div className="flex items-center gap-3"><Status s={one.status} />{one.status !== 'verified' ? <Button busy={status.isPending} onClick={() => status.mutate('verified')}>{t('وثّق الشركة', 'Verify')}</Button> : null}{one.status !== 'suspended' ? <Button tone="bad" busy={status.isPending} onClick={() => status.mutate('suspended')}>{t('وقّفها', 'Suspend')}</Button> : null}</div><section><h3 className="mb-3 font-bold">{t('أوراق الشركة', 'Company papers')}</h3><CompanyPapers id={one.id} /></section><section><h3 className="mb-3 font-bold">{t('اصرف أختام مرقّمة', 'Issue numbered seals')}</h3><Form columns={1} busy={seals.isPending} submit={t('اصرف', 'Issue')} value={{ quantity: 100 }} fields={[{ name: 'quantity', ar: 'العدد', en: 'How many', type: 'number', min: 1, max: 5000 }]} onSubmit={(v) => seals.mutate(v)} /></section></div> : null}</Dialog>
    </>
  );
}
export function Carriers() {
  const { l, t } = useT();
  return (
    <>
      <PageHead title={t('شركات الشحن', 'Shipping companies')} lead={t('الطاقة المتغطية متحسوبة من مشاوير متخططة فعلًا في المنطقة، مش وعد.', 'Covered capacity is counted from trips really planned into the area. It is not a promise.')} />
      <List table="capacity">{(rows) => <Table label={t('طلبات الطاقة', 'Capacity requests')} rows={rows} id={(r) => r.id} search={(r) => `${r.company} ${r.areaAr} ${r.areaEn}`} empty={<Empty title={t('مفيش طلبات طاقة', 'No capacity requests')} />} columns={[{ key: 'c', head: t('الشركة', 'Company'), cell: (r) => r.company, sort: (r) => r.company }, { key: 'a', head: t('المنطقة', 'Area'), cell: (r) => (l === 'ar' ? r.areaAr : r.areaEn) }, { key: 'd', head: t('الفترة', 'Dates'), cell: (r) => `${day(r.startsOn, l)} – ${day(r.endsOn, l)}`, sort: (r) => r.startsOn }, { key: 'v', head: t('متغطي من المطلوب في اليوم', 'Covered of wanted, per day'), cell: (r) => <span className="grid min-w-28 gap-1 md:min-w-40"><span>{num(r.coveredDaily, l)} / {num(r.dailyVolume, l)}</span><span className="h-2.5 rounded-full bg-bg"><span className="block h-full rounded-full bg-pistachio" style={{ width: `${Math.min(100, (r.coveredDaily / r.dailyVolume) * 100)}%` }} /></span></span>, sort: (r) => r.coveredDaily / r.dailyVolume }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.status} /> }]} />}</List>
    </>
  );
}
export function Users() {
  const { l, t } = useT(), [one, setOne] = useState<Row<'users'> | null>(null);
  const role = useAction((v: { staffRole: unknown }) => api('POST', `/admin/users/${one!.id}/role`, { staffRole: v.staffRole === 'none' ? null : v.staffRole }), t('اتغيّر الدور', 'Role changed'), () => setOne(null));
  const stop = useAction((suspended: boolean) => api('POST', `/admin/users/${one!.id}/suspend`, { suspended }), t('تمام', 'Done'), () => setOne(null));
  return (
    <>
      <PageHead title={t('الحسابات والأدوار', 'Users and roles')} />
      <List table="users">{(rows) => <Table label={t('الحسابات', 'Users')} rows={rows} id={(r) => r.id} search={(r) => `${r.name} ${r.email}`} onRow={setOne} empty={<Empty title={t('مفيش حسابات', 'No users')} />} columns={[{ key: 'n', head: t('الاسم', 'Name'), cell: (r) => <button type="button" onClick={() => setOne(r)} className="text-start underline">{r.name}</button>, sort: (r) => r.name }, { key: 'e', head: t('الإيميل', 'Email'), cell: (r) => <Code>{r.email}</Code> }, { key: 'r', head: t('دور في الفريق', 'Staff role'), cell: (r) => (r.staffRole ? roleLabel(r.staffRole, l) : '—'), sort: (r) => r.staffRole ?? '' }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.suspendedAt ? 'suspended' : 'active'} /> }, { key: 'c', head: t('اتعمل', 'Created'), cell: (r) => when(r.createdAt, l), sort: (r) => r.createdAt }]} />}</List>
      <Dialog open={one !== null} onClose={() => setOne(null)} title={one?.name ?? ''}>{one ? <div className="grid gap-6"><p><Code>{one.email}</Code></p><Form columns={1} busy={role.isPending} submit={t('غيّر الدور', 'Change the role')} value={{ staffRole: one.staffRole ?? 'none' }} fields={[{ name: 'staffRole', ar: 'دوره في الفريق', en: 'Staff role', type: 'select', options: [['none', t('مش من الفريق', 'Not staff')], ...(['support', 'finance', 'admin'] as const).map((r) => [r, roleLabel(r, l)] as const)] }]} onSubmit={(v) => role.mutate(v as { staffRole: unknown })} /><Button tone={one.suspendedAt ? 'line' : 'bad'} className="justify-self-start" busy={stop.isPending} onClick={() => stop.mutate(!one.suspendedAt)}>{one.suspendedAt ? t('رجّع الحساب', 'Restore the account') : t('وقّف الحساب', 'Suspend the account')}</Button><p className="text-sm text-ink-muted">{t('الإيقاف ممكن ترجع فيه في أي وقت، ومفيش إيقاف تلقائي.', 'Suspending can always be undone, and it never happens automatically.')}</p></div> : null}</Dialog>
    </>
  );
}
