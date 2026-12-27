'use client';
import { useState } from 'react';
import { Form } from '@/components/ui/form';
import { Button, Code, Dialog, Empty, Failed, Loading, Panel, Tag } from '@/components/ui/kit';
import { Table } from '@/components/ui/table';
import { api } from '@/lib/api';
import { money, when } from '@/lib/format';
import { statusLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PageHead } from '../shell';
import { List, type Row } from './data';

type Notice = { active: boolean; ar: string; en: string };
export function Content() {
  const { l, t } = useT(), q = useApi<{ notice?: Notice }>('/admin/settings'), [line, setLine] = useState<Row<'lines'> | null>(null);
  const save = useAction((v: object) => api('PUT', '/admin/settings/notice', v), t('الشريط اتحدّث', 'Notice updated'));
  const page = useAction((v: Record<string, unknown>) => api('PUT', `/admin/lines/${line!.id}`, { nameAr: line!.nameAr, nameEn: line!.nameEn, published: v.published, content: v.ar && v.en ? { ar: v.ar, en: v.en } : null }), t('الصفحة اتحفظت', 'Page saved'), () => setLine(null));
  return (
    <>
      <PageHead title={t('محتوى الموقع', 'Website content')} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title={t('شريط إعلان فوق الموقع', 'Notice above the website')} line="mango">{q.error ? <Failed error={q.error} /> : !q.data ? <Loading rows={1} /> : <Form key={q.dataUpdatedAt} columns={1} busy={save.isPending} submit={t('احفظ', 'Save')} value={q.data.notice ?? { active: false }} fields={[{ name: 'ar', ar: 'بالعربي', en: 'In Arabic', max: 200, optional: true }, { name: 'en', ar: 'بالإنجليزي', en: 'In English', max: 200, optional: true, ltr: true }, { name: 'active', ar: 'ظاهر دلوقتي', en: 'Showing now', type: 'bool' }]} onSubmit={(v) => save.mutate({ ...v, ar: v.ar ?? '', en: v.en ?? '' })} />}</Panel>
        <Panel title={t('صفحات الخطوط', 'Line pages')}><p className="mb-4 text-ink-muted">{t('الصفحة بتتنشر لما يكون فيها كلام حقيقي عن الخط: ٢٠٠ حرف على الأقل بكل لغة.', 'A page can be published only with real words about the line: at least 200 characters in each language.')}</p><List table="lines">{(rows) => <ul className="divide-y divide-grout">{rows.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2.5"><span>{l === 'ar' ? r.nameAr : r.nameEn} <Tag tone={r.published ? 'ok' : 'plain'}>{r.published ? t('منشورة', 'Published') : t('مش منشورة', 'Not published')}</Tag></span><Button tone="line" onClick={() => setLine(r)}>{t('اكتب', 'Write')}</Button></li>)}</ul>}</List></Panel>
      </div>
      <Dialog open={line !== null} onClose={() => setLine(null)} title={line ? (l === 'ar' ? line.nameAr : line.nameEn) : ''}>{line ? <Form key={line.id} columns={1} busy={page.isPending} submit={t('احفظ', 'Save')} value={{ ar: line.content?.ar, en: line.content?.en, published: line.published }} fields={[{ name: 'ar', ar: 'النص العربي', en: 'Arabic text', type: 'area', max: 8000, optional: true }, { name: 'en', ar: 'النص الإنجليزي', en: 'English text', type: 'area', max: 8000, optional: true, ltr: true }, { name: 'published', ar: 'انشرها', en: 'Publish it', type: 'bool' }]} onSubmit={(v) => page.mutate(v)} /> : null}</Dialog>
    </>
  );
}
const leadKinds: Record<string, [string, string]> = { contact: ['تواصل', 'Contact'], newsletter: ['النشرة', 'Newsletter'], enterprise: ['شركات كبيرة', 'Enterprise'], carrier: ['شركة شحن', 'Shipping company'], point: ['محل شريك', 'Partner shop'] };
export function Leads() {
  const { l, t } = useT(), move = useAction((r: { id: string; status: string }) => api('POST', `/admin/leads/${r.id}`, { status: r.status }), t('اتحدّثت', 'Updated'));
  return (
    <>
      <PageHead title={t('الاستفسارات', 'Enquiries')} />
      <List table="leads">{(rows) => <Table label={t('الاستفسارات', 'Enquiries')} rows={rows} id={(r) => r.id} search={(r) => `${r.name} ${r.email} ${r.phone} ${r.message}`} empty={<Empty title={t('لسه محدش بعت', 'Nobody has written yet')} />} columns={[{ key: 'n', head: t('مين', 'Who'), cell: (r) => <>{r.name ?? '—'}<span className="block text-sm font-normal text-ink-muted"><Code>{r.email ?? r.phone}</Code></span></> }, { key: 'k', head: t('عن إيه', 'About'), cell: (r) => leadKinds[r.kind]?.[l === 'ar' ? 0 : 1], sort: (r) => r.kind }, { key: 'm', head: t('الرسالة', 'Message'), cell: (r) => <span className="block max-w-lg whitespace-pre-line">{r.message ?? '—'}</span> }, { key: 'd', head: t('امتى', 'When'), cell: (r) => when(r.createdAt, l), sort: (r) => r.createdAt }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <select aria-label={t('الحالة', 'Status')} value={r.status} onChange={(e) => move.mutate({ id: r.id, status: e.target.value })} className="min-h-11 rounded-md border-2 border-grout bg-surface px-2">{['new', 'contacted', 'closed'].map((s) => <option key={s} value={s}>{statusLabel(s, l)}</option>)}</select>, sort: (r) => r.status }]} />}</List>
    </>
  );
}
export function Testimonials() {
  const { l, t } = useT(), [one, setOne] = useState<Row<'testimonials'> | 'new' | null>(null);
  const save = useAction((v: object) => api('PUT', `/admin/testimonials/${one === 'new' ? 'new' : one!.id}`, v), t('اتحفظ', 'Saved'), () => setOne(null)), remove = useAction((id: string) => api('DELETE', `/admin/testimonials/${id}`), t('اتمسح', 'Deleted'));
  return (
    <>
      <PageHead title={t('آراء الناس', 'Testimonials')} lead={t('الموقع مابيعرضش أي رأي غير من هنا. اكتب رأي حقيقي بس، وسجّل الموافقة عليه.', 'The website shows only what is added here. Enter real words from real people, with their permission recorded.')}><Button icon="add" onClick={() => setOne('new')}>{t('رأي جديد', 'New testimonial')}</Button></PageHead>
      <List table="testimonials">{(rows) => rows.length === 0 ? <Panel><Empty title={t('مفيش آراء، فمفيش حاجة ظاهرة على الموقع', 'None yet, so the website shows none')} /></Panel> : <ul className="grid gap-4 lg:grid-cols-2">{rows.map((r) => <li key={r.id}><Panel title={r.name} action={<Tag tone={r.published ? 'ok' : 'plain'}>{r.published ? t('ظاهر', 'Showing') : t('مخفي', 'Hidden')}</Tag>}><p className="text-ink-muted">{r.role}</p><blockquote className="my-3">{l === 'ar' ? (r.quoteAr ?? r.quoteEn) : (r.quoteEn ?? r.quoteAr)}</blockquote><div className="flex gap-2"><Button tone="line" onClick={() => setOne(r)}>{t('عدّل', 'Edit')}</Button><Button tone="quiet" busy={remove.isPending} onClick={() => remove.mutate(r.id)}>{t('امسح', 'Delete')}</Button></div></Panel></li>)}</ul>}</List>
      <Dialog open={one !== null} onClose={() => setOne(null)} title={t('رأي', 'Testimonial')}>{one ? <Form key={one === 'new' ? 'new' : one.id} busy={save.isPending} submit={t('احفظ', 'Save')} value={one === 'new' ? {} : one} fields={[{ name: 'name', ar: 'الاسم', en: 'Name', max: 80 }, { name: 'role', ar: 'بيعمل إيه', en: 'What they do', max: 80 }, { name: 'quoteAr', ar: 'كلامه بالعربي', en: 'Their words in Arabic', type: 'area', optional: true, max: 500 }, { name: 'quoteEn', ar: 'كلامه بالإنجليزي', en: 'Their words in English', type: 'area', optional: true, max: 500 }, { name: 'consentNote', ar: 'وافق امتى وإزاي؟', en: 'When and how did they agree?', optional: true, max: 300, wide: true, hint: t('لازم قبل النشر.', 'Required before publishing.') }, { name: 'published', ar: 'اعرضه على الموقع', en: 'Show it on the website', type: 'bool' }]} onSubmit={(v) => save.mutate(v)} /> : null}</Dialog>
    </>
  );
}
export function Audit() {
  const { l, t } = useT();
  return (
    <>
      <PageHead title={t('سجل العمليات', 'Audit log')} lead={t('آخر ٣٠٠ عملية حساسة. السجل للقراءة بس.', 'The last 300 sensitive actions. Read only.')} />
      <List table="audit">{(rows) => <Table label={t('السجل', 'Log')} rows={rows} id={(r) => r.id} search={(r) => `${r.action} ${r.who} ${r.targetKind} ${r.targetId}`} empty={<Empty title={t('السجل فاضي', 'The log is empty')} />} columns={[{ key: 'd', head: t('امتى', 'When'), cell: (r) => <span className="whitespace-nowrap">{when(r.createdAt, l)}</span>, sort: (r) => r.createdAt }, { key: 'w', head: t('مين', 'Who'), cell: (r) => (r.who ? <Code>{r.who}</Code> : t('النظام', 'System')), sort: (r) => r.who ?? '' }, { key: 'a', head: t('العملية', 'Action'), cell: (r) => <Code>{r.action}</Code>, sort: (r) => r.action }, { key: 't', head: t('على إيه', 'On'), cell: (r) => <Code>{r.targetKind} {r.targetId?.slice(0, 12)}</Code> }, { key: 'x', head: t('التفاصيل', 'Details'), cell: (r) => (Object.keys(r.data).length ? <details><summary className="cursor-pointer underline">{t('افتح', 'Open')}</summary><pre tabIndex={0} dir="ltr" className="max-w-md overflow-x-auto text-start text-xs">{JSON.stringify(r.data, null, 1)}</pre></details> : '—') }]} />}</List>
    </>
  );
}
const services: Record<string, [string, string, string, string]> = {
  payments: ['الدفع أونلاين', 'Online payments', 'صفحة دفع تجريبية محلية', 'A local test checkout'], payouts: ['التحويلات للناس والشركات', 'Payouts', 'يدوي: الحسابات بتحوّل وتسجّل', 'Manual: finance sends and records'], sms: ['رسايل الكود SMS', 'SMS codes', 'بتتكتب في شاشة السيرفر بس', 'Written to the server console only'], whatsapp: ['واتساب', 'WhatsApp', 'بيتكتب في شاشة السيرفر بس', 'Written to the server console only'], calls: ['مكالمات بأرقام مخفية', 'Masked calls', 'مابتتصلش فعلًا', 'No real call is made'], email: ['الإيميل', 'Email', 'بيتكتب في شاشة السيرفر بس', 'Written to the server console only'], push: ['إشعارات التطبيق', 'App notifications', 'مابتتبعتش للموبايلات', 'Not sent to phones'], storage: ['تخزين الصور', 'Photo storage', 'على هارد السيرفر، متشفّرة', 'On the server disk, encrypted'], database: ['قاعدة البيانات', 'Database', 'قاعدة محلية للتجربة', 'A local database for trials'], jobs: ['الشغل المجدول', 'Scheduled jobs', 'مش شغال', 'Not running'], secret: ['مفتاح التشفير', 'Encryption key', 'مفتاح تجريبي', 'A trial key'],
};
export function Settings() {
  const { l, t } = useT(), q = useApi<{ items: { name: string; env: string[]; connected: boolean }[] }>('/admin/system'), [plan, setPlan] = useState<Row<'plans'> | null>(null);
  const save = useAction((v: object) => api('PUT', `/admin/plans/${plan!.id}`, v), t('الباقة اتحفظت', 'Plan saved'), () => setPlan(null));
  return (
    <>
      <PageHead title={t('الإعدادات', 'Settings')} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title={t('الخدمات الخارجية', 'Outside services')}>{q.error ? <Failed error={q.error} /> : !q.data ? <Loading rows={2} /> : <ul className="divide-y divide-grout">{q.data.items.map((s) => { const n = services[s.name]!; return <li key={s.name} className="flex items-start justify-between gap-4 py-3"><span><b>{l === 'ar' ? n[0] : n[1]}</b><span className="block text-sm text-ink-muted">{s.connected ? <Code>{s.env.join(', ')}</Code> : <>{l === 'ar' ? n[2] : n[3]}{t('. المتغيّر: ', '. Variable: ')}<Code>{s.env.join(', ')}</Code></>}</span></span><Tag tone={s.connected ? 'ok' : 'warn'}>{s.connected ? t('متوصلة', 'Connected') : t('محلية', 'Local')}</Tag></li>; })}</ul>}</Panel>
        <Panel title={t('باقات الشركات', 'Company plans')}><List table="plans">{(rows) => <ul className="divide-y divide-grout">{rows.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 py-3"><span><b>{l === 'ar' ? p.nameAr : p.nameEn}</b> <Tag tone={p.active ? 'ok' : 'plain'}>{p.active ? t('معروضة', 'On sale') : t('مخفية', 'Hidden')}</Tag><span className="block text-ink-muted">{p.monthlyPrice ? t(`${money(p.monthlyPrice, l)} في الشهر`, `${money(p.monthlyPrice, l)} a month`) : t('مجانية', 'Free')}</span></span><Button tone="line" onClick={() => setPlan(p)}>{t('عدّل', 'Edit')}</Button></li>)}</ul>}</List></Panel>
      </div>
      <Dialog open={plan !== null} onClose={() => setPlan(null)} title={plan ? (l === 'ar' ? plan.nameAr : plan.nameEn) : ''}>{plan ? <Form key={plan.id} busy={save.isPending} submit={t('احفظ', 'Save')} value={plan} fields={[{ name: 'nameAr', ar: 'الاسم بالعربي', en: 'Name in Arabic', max: 60 }, { name: 'nameEn', ar: 'الاسم بالإنجليزي', en: 'Name in English', max: 60, ltr: true }, { name: 'monthlyPrice', ar: 'السعر في الشهر', en: 'Price a month', type: 'money' }, { name: 'discountBp', ar: 'خصم على رسوم الشحنة ٪', en: 'Discount on each parcel %', type: 'percent', max: 50 }, { name: 'active', ar: 'معروضة للبيع', en: 'On sale', type: 'bool' }]} onSubmit={(v) => save.mutate(v)} /> : null}</Dialog>
    </>
  );
}
