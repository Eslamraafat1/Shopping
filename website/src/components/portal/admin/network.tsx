'use client';
import { useState } from 'react';
import { Form, type FieldDef } from '@/components/ui/form';
import { Button, Code, Dialog, Empty, Failed, Loading, Panel, Tag } from '@/components/ui/kit';
import { Table } from '@/components/ui/table';
import { api } from '@/lib/api';
import { clock, money, num } from '@/lib/format';
import { modeLabel, transportLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import { PageHead } from '../shell';
import { List, Tabs, useList, type Row } from './data';
import { Status } from './operations';

const place: FieldDef[] = [{ name: 'lat', ar: 'خط العرض', en: 'Latitude', type: 'number', min: -90, max: 90, ltr: true }, { name: 'lng', ar: 'خط الطول', en: 'Longitude', type: 'number', min: -180, max: 180, ltr: true }];
const pickKeys = (o: object, keys: string[]): Record<string, unknown> => Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k)));

export function Points() {
  const { l, t } = useT(), areas = useList('areas'), shops = useList('shops'), [one, setOne] = useState<Row<'points'> | 'new' | null>(null), [shop, setShop] = useState<Row<'points'> | null>(null);
  const save = useAction((v: Record<string, unknown>) => api('PUT', `/admin/points/${one === 'new' ? 'new' : one!.id}`, v), t('اتحفظت', 'Saved'), () => setOne(null));
  const saveShop = useAction((v: Record<string, unknown>) => api('PUT', '/admin/shops', { ...v, pointId: shop!.id }), t('المحل اتظبط', 'Shop saved'), () => setShop(null));
  if (areas.error) return <Failed error={areas.error} />;
  if (!areas.data || !shops.data) return <Loading />;
  const area = (id: string): string => { const a = areas.data.items.find((x) => x.id === id); return a ? (l === 'ar' ? a.nameAr : a.nameEn) : id; }, shopOf = (id: string) => shops.data.items.find((s) => s.pointId === id);
  const fields: FieldDef[] = [
    { name: 'nameAr', ar: 'الاسم بالعربي', en: 'Name in Arabic', max: 100 }, { name: 'nameEn', ar: 'الاسم بالإنجليزي', en: 'Name in English', max: 100, ltr: true }, { name: 'areaId', ar: 'المنطقة', en: 'Area', type: 'select', options: areas.data.items.map((a) => [a.id, l === 'ar' ? a.nameAr : a.nameEn]) }, { name: 'kind', ar: 'النوع', en: 'Kind', type: 'select', options: [['meeting', t('نقطة لقاء', 'Meeting point')], ['partner_shop', t('محل شريك', 'Partner shop')]] }, ...place,
    { name: 'opensMin', ar: 'بتفتح', en: 'Opens', type: 'time' }, { name: 'closesMin', ar: 'بتقفل', en: 'Closes', type: 'time' }, { name: 'directionsAr', ar: 'توصل إزاي؟ (عربي)', en: 'How to find it, in Arabic', type: 'area', optional: true, max: 300 }, { name: 'directionsEn', ar: 'توصل إزاي؟ (إنجليزي)', en: 'How to find it, in English', type: 'area', optional: true, max: 300 }, { name: 'active', ar: 'شغالة', en: 'Open for use', type: 'bool' },
  ];
  return (
    <>
      <PageHead title={t('النقط والمحلات', 'Points and partner shops')}><Button icon="add" onClick={() => setOne('new')}>{t('نقطة جديدة', 'New point')}</Button></PageHead>
      <List table="points">{(rows) => <Table label={t('النقط', 'Points')} rows={rows} id={(r) => r.id} search={(r) => `${r.nameAr} ${r.nameEn} ${area(r.areaId)}`} empty={<Empty title={t('مفيش نقط', 'No points')} />} columns={[{ key: 'n', head: t('النقطة', 'Point'), cell: (r) => (l === 'ar' ? r.nameAr : r.nameEn), sort: (r) => r.nameAr }, { key: 'a', head: t('المنطقة', 'Area'), cell: (r) => area(r.areaId), sort: (r) => area(r.areaId) }, { key: 'h', head: t('المواعيد', 'Hours'), cell: (r) => <span className="whitespace-nowrap">{clock(r.opensMin, l)} – {clock(r.closesMin, l)}</span> }, { key: 'k', head: t('مين مسؤول', 'Run by'), cell: (r) => { const s = shopOf(r.id); return s ? <><Code>{s.operator}</Code> <Status s={s.status} /></> : t('نقطة عامة', 'Public point'); } }, { key: 's', head: t('الحالة', 'Status'), cell: (r) => <Status s={r.active ? 'active' : 'paused'} /> }, { key: 'x', head: '', end: true, cell: (r) => <span className="flex justify-end gap-2"><Button tone="line" onClick={() => setOne(r)}>{t('عدّل', 'Edit')}</Button><Button tone="quiet" onClick={() => setShop(r)}>{t('المحل', 'Shop')}</Button></span> }]} />}</List>
      <Dialog open={one !== null} onClose={() => setOne(null)} title={one === 'new' ? t('نقطة جديدة', 'New point') : t('عدّل النقطة', 'Edit the point')}>{one ? <Form key={one === 'new' ? 'new' : one.id} fields={fields} value={one === 'new' ? { opensMin: 480, closesMin: 1320, active: true } : one} submit={t('احفظ', 'Save')} busy={save.isPending} onSubmit={(v) => save.mutate(v)} /> : null}</Dialog>
      <Dialog open={shop !== null} onClose={() => setShop(null)} title={t('محل شريك', 'Partner shop')}>{shop ? <Form key={shop.id} columns={1} busy={saveShop.isPending} submit={t('احفظ', 'Save')} value={{ operatorEmail: shopOf(shop.id)?.operator ?? '', shelfCapacity: shopOf(shop.id)?.shelfCapacity ?? 20, status: shopOf(shop.id)?.status ?? 'active' }} fields={[{ name: 'operatorEmail', ar: 'إيميل صاحب المحل', en: 'Operator’s email', type: 'email', ltr: true, hint: t('لازم يكون عامل حساب.', 'They need an account first.') }, { name: 'shelfCapacity', ar: 'الرف يشيل كام طرد؟', en: 'Shelf capacity', type: 'number', min: 1, max: 500 }, { name: 'status', ar: 'الحالة', en: 'Status', type: 'select', options: [['active', t('شغال', 'Active')], ['applied', t('قدّم', 'Applied')], ['paused', t('واقف', 'Paused')]] }]} onSubmit={(v) => saveShop.mutate(v)} /> : null}</Dialog>
    </>
  );
}
export function Areas() {
  const { l, t } = useT(), [tab, setTab] = useState<'areas' | 'lines'>('areas'), [area, setArea] = useState<Row<'areas'> | 'new' | null>(null), [line, setLine] = useState<Row<'lines'> | null>(null);
  const saveArea = useAction((v: object) => api('PUT', `/admin/areas/${area === 'new' ? 'new' : area!.id}`, v), t('اتحفظت', 'Saved'), () => setArea(null));
  const saveLine = useAction((v: object) => api('PUT', `/admin/lines/${line!.id}`, { published: line!.published, content: line!.content, ...v }), t('اتحفظ', 'Saved'), () => setLine(null));
  return (
    <>
      <PageHead title={t('المناطق والخطوط', 'Areas and lines')}><Button icon="add" onClick={() => setArea('new')}>{t('منطقة جديدة', 'New area')}</Button></PageHead>
      <Tabs label={t('عرض', 'View')} value={tab} onChange={setTab} items={[['areas', t('المناطق', 'Areas')], ['lines', t('الخطوط', 'Lines')]]} />
      {tab === 'areas' ? <List table="areas">{(rows) => <Table label={t('المناطق', 'Areas')} rows={rows} id={(r) => r.id} search={(r) => `${r.nameAr} ${r.nameEn}`} empty={<Empty title={t('مفيش مناطق', 'No areas')} />} columns={[{ key: 'n', head: t('المنطقة', 'Area'), cell: (r) => (l === 'ar' ? r.nameAr : r.nameEn), sort: (r) => r.nameAr }, { key: 's', head: t('الرابط', 'Address name'), cell: (r) => <Code>{r.slug}</Code> }, { key: 'p', head: t('المكان', 'Position'), cell: (r) => <Code>{r.lat.toFixed(4)}, {r.lng.toFixed(4)}</Code> }, { key: 'l', head: t('الحالة', 'Status'), cell: (r) => <Tag tone={r.live ? 'ok' : 'plain'}>{r.live ? t('مفتوحة', 'Open') : t('مقفولة', 'Closed')}</Tag> }, { key: 'x', head: '', end: true, cell: (r) => <Button tone="line" onClick={() => setArea(r)}>{t('عدّل', 'Edit')}</Button> }]} />}</List>
        : <List table="lines">{(rows) => <Table label={t('الخطوط', 'Lines')} rows={rows} id={(r) => r.id} empty={<Empty title={t('مفيش خطوط', 'No lines')} />} columns={[{ key: 'n', head: t('الخط', 'Line'), cell: (r) => <span className="inline-flex items-center gap-3"><i className="h-3 w-8 rounded-full" style={{ background: `var(--${r.color})` }} />{l === 'ar' ? r.nameAr : r.nameEn}</span> }, { key: 'm', head: t('المواصلة', 'Transport'), cell: (r) => transportLabel(r.mode, l) }, { key: 'p', head: t('صفحته على الموقع', 'Its page'), cell: (r) => <Tag tone={r.published ? 'ok' : 'plain'}>{r.published ? t('منشورة', 'Published') : t('مش منشورة', 'Not published')}</Tag> }, { key: 'x', head: '', end: true, cell: (r) => <Button tone="line" onClick={() => setLine(r)}>{t('عدّل', 'Edit')}</Button> }]} />}</List>}
      <Dialog open={area !== null} onClose={() => setArea(null)} title={t('المنطقة', 'Area')}>{area ? <Form key={area === 'new' ? 'new' : area.id} busy={saveArea.isPending} submit={t('احفظ', 'Save')} value={area === 'new' ? { live: true } : area} fields={[{ name: 'nameAr', ar: 'الاسم بالعربي', en: 'Name in Arabic', max: 60 }, { name: 'nameEn', ar: 'الاسم بالإنجليزي', en: 'Name in English', max: 60, ltr: true }, { name: 'slug', ar: 'الرابط (حروف إنجليزي صغيرة)', en: 'Address name', max: 40, ltr: true, wide: true }, ...place, { name: 'live', ar: 'مفتوحة للشغل', en: 'Open for parcels', type: 'bool' }]} onSubmit={(v) => saveArea.mutate(v)} /> : null}</Dialog>
      <Dialog open={line !== null} onClose={() => setLine(null)} title={t('الخط', 'Line')}>{line ? <Form key={line.id} busy={saveLine.isPending} submit={t('احفظ', 'Save')} value={line} fields={[{ name: 'nameAr', ar: 'الاسم بالعربي', en: 'Name in Arabic', max: 80 }, { name: 'nameEn', ar: 'الاسم بالإنجليزي', en: 'Name in English', max: 80, ltr: true }]} onSubmit={(v) => saveLine.mutate(v)} /> : null}</Dialog>
    </>
  );
}
export function TrustPolicy() { const q = useList('trust-levels'); return q.error ? <Failed error={q.error} /> : !q.data ? <Loading /> : <Levels key={q.dataUpdatedAt} rows={q.data.items} />; }
function Levels({ rows }: { rows: Row<'trust-levels'>[] }) {
  const { l, t } = useT(), [v, set] = useState(() => rows.map((r) => ({ level: r.level, minScore: r.minScore, maxParcelValue: r.maxParcelValue / 100, maxParcels: r.maxParcels, maxCashHeld: r.maxCashHeld / 100 })));
  const save = useAction(() => api('PUT', '/admin/trust-levels', { levels: v.map((r) => ({ ...r, maxParcelValue: Math.round(r.maxParcelValue * 100), maxCashHeld: Math.round(r.maxCashHeld * 100) })) }), t('السياسة اشتغلت على أي عرض جديد', 'The policy now applies to every new offer'));
  const cols = [['minScore', t('من كام نقطة', 'From score')], ['maxParcelValue', t('أقصى قيمة للطرد (جنيه)', 'Highest parcel value (EGP)')], ['maxParcels', t('أقصى عدد', 'Most parcels')], ['maxCashHeld', t('أقصى كاش (جنيه)', 'Most cash (EGP)')]] as const;
  return (
    <>
      <PageHead title={t('سياسة الثقة', 'Trust policy')} lead={t('كل مستوى بيفتح حدود أكبر. النقط لازم تبدأ من صفر وتزيد. القيم دي هي اللي بتظهر على الموقع والتطبيق.', 'Each level opens higher limits. Scores start at zero and must rise. The website and the app show these values.')} />
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-4">
        {v.map((r, i) => <fieldset key={r.level} className="grid items-end gap-4 rounded-md border-2 border-grout bg-surface p-4 sm:grid-cols-2 xl:grid-cols-[8rem_repeat(4,minmax(0,1fr))]" style={{ marginInlineStart: `${i * 1.5}%` }}><legend className="sr-only">{t(`المستوى ${num(r.level, l)}`, `Level ${num(r.level, l)}`)}</legend><b className="font-display text-xl" aria-hidden>{t(`المستوى ${num(r.level, l)}`, `Level ${num(r.level, l)}`)}</b>{cols.map(([k, name]) => <label key={k} className="grid min-w-0 gap-1 text-sm"><span>{name}</span><input type="number" min={k === 'maxParcels' ? 1 : 0} required value={r[k]} onChange={(e) => set((x) => x.map((y, n) => (n === i ? { ...y, [k]: Number(e.target.value) } : y)))} className="min-h-11 w-full min-w-0 rounded-md border-2 border-grout bg-surface px-3 text-base" /></label>)}</fieldset>)}
        <Button type="submit" className="justify-self-start" busy={save.isPending}>{t('شغّل السياسة', 'Apply the policy')}</Button>
      </form>
    </>
  );
}
type Policies = Record<'route' | 'on_demand' | 'full_time', { enabled: boolean; maxParcels: number }>;
export function WorkModes() {
  const { l, t } = useT(), q = useApi<{ work_policies: Policies }>('/admin/settings'), save = useAction((v: Policies) => api('PUT', '/admin/settings/work_policies', v), t('اتحفظ', 'Saved'));
  if (q.error) return <Failed error={q.error} />;
  if (!q.data) return <Loading />;
  const now = q.data.work_policies, notes = { route: t('طرود على مشوار الشخص المعتاد.', 'Parcels that fit someone’s usual trip.'), on_demand: t('شغل قريب من ناس قالت إنها فاضية دلوقتي.', 'Nearby jobs for people who said they are free now.'), full_time: t('ورديات كاملة بأكتر من طرد.', 'Whole shifts with several parcels.') };
  return (
    <>
      <PageHead title={t('أنظمة الشغل', 'Work modes')} lead={t('قفل نظام بيوقف العروض الجديدة بس. اللي شايل طرد بيكمّله.', 'Closing a mode only stops new offers. Anyone already carrying finishes.')} />
      <div className="grid gap-6 lg:grid-cols-3">{(['route', 'on_demand', 'full_time'] as const).map((m) => <Panel key={m} title={modeLabel(m, l)} line={({ route: 'mango', on_demand: 'sky', full_time: 'pistachio' } as const)[m]}><p className="mb-4 text-ink-muted">{notes[m]}</p><Form key={`${m}${now[m].enabled}${now[m].maxParcels}`} columns={1} busy={save.isPending} submit={t('احفظ', 'Save')} value={now[m]} fields={[{ name: 'enabled', ar: 'شغال', en: 'Open', type: 'bool' }, { name: 'maxParcels', ar: 'أقصى طرود مع الشخص', en: 'Most parcels per person', type: 'number', min: 1, max: 30 }]} onSubmit={(v) => save.mutate({ ...now, [m]: v as Policies['route'] })} /></Panel>)}</div>
    </>
  );
}
export function Countries() {
  const { l, t } = useT(), save = useAction((r: { code: string; v: Record<string, unknown> }) => api('PUT', `/admin/countries/${r.code}`, r.v), t('اتحفظ', 'Saved'));
  return (
    <>
      <PageHead title={t('البلاد', 'Countries')} lead={t('افتح بلد جديدة بعد ما المراجعة القانونية والأسعار والنقط تجهز.', 'Open a country only after its legal review, prices and points are ready.')} />
      <List table="countries">{(rows) => <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">{rows.map((c) => <Panel key={c.code} title={l === 'ar' ? c.nameAr : c.nameEn} action={<Tag tone={c.live ? 'ok' : 'plain'}>{c.live ? t('مفتوحة', 'Open') : t('مقفولة', 'Closed')}</Tag>}><p className="mb-4 text-ink-muted">{money(100, l, c.currency)} · <Code>+{c.dialCode}</Code> · <Code>{c.timeZone}</Code></p><Form columns={1} busy={save.isPending} submit={t('احفظ', 'Save')} value={c} fields={[{ name: 'transportModes', ar: 'المواصلات (بفاصلة)', en: 'Transport, separated by commas', type: 'list', ltr: true }, { name: 'identityDocuments', ar: 'المستندات (بفاصلة)', en: 'Identity documents, separated by commas', type: 'list', ltr: true }, { name: 'live', ar: 'مفتوحة', en: 'Open', type: 'bool' }]} onSubmit={(v) => save.mutate({ code: c.code, v: pickKeys(v, ['live', 'transportModes', 'identityDocuments']) })} /></Panel>)}</div>}</List>
    </>
  );
}
