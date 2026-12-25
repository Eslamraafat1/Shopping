'use client';
import { useState } from 'react';
import { Button, Code, Panel } from '@/components/ui/kit';
import { categories } from '@/contract/shipments';
import { Link } from '@/i18n/navigation';
import { api, type Json } from '@/lib/api';
import { num } from '@/lib/format';
import { categoryLabel, errorLabel } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useAction, usePoints } from '@/lib/use-api';
import type { importShipments } from '@/server/company';
import { useCompany } from '../context';
import { PageHead } from '../shell';

type Result = Json<Awaited<ReturnType<typeof importShipments>>>;
const cols = ['reference', 'category', 'description', 'size', 'weightG', 'declaredValue', 'cod', 'originPointId', 'destinationPointId', 'recipientFirstName', 'recipientPhone', 'deadline'];
export function Import() {
  const { l, t } = useT(), c = useCompany(), { items, name } = usePoints(), [file, setFile] = useState<{ name: string; text: string } | null>(null), [key, setKey] = useState(() => crypto.randomUUID()), [result, setResult] = useState<Result | null>(null);
  const run = useAction(() => api<Result>('POST', `/companies/${c.id}/import`, { csv: file!.text }, key), undefined, setResult);
  const take = async (f: File | undefined): Promise<void> => { if (!f) return; setResult(null); setKey(crypto.randomUUID()); setFile({ name: f.name, text: (await f.text()).replace(/^\uFEFF/, '') }); };
  const template = (): void => {
    const due = new Date(Date.now() + 2 * 86_400_000).toISOString();
    const row = ['1001', 'fashion', 'Cotton blouse', 'M', '450', '650', '650', items[0]?.id ?? '', items[1]?.id ?? '', 'Mona', '01012345678', due];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`\uFEFF${cols.join(',')}\r\n${row.join(',')}\r\n`], { type: 'text/csv' })); a.download = 'belmarra-shipments.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <PageHead title={t('ارفع ملف أوردرات', 'Import a file of orders')} lead={t('لحد ٥٠٠ صف. السطر السليم بيبقى مسودة، والسطر الغلط بنقولك فيه إيه. غلطة واحدة مابتوقفش الملف.', 'Up to 500 rows. Good rows become drafts and bad rows come back with the reason. One mistake never stops the file.')}><Button tone="line" icon="download" onClick={template}>{t('نزّل نموذج', 'Download a template')}</Button></PageHead>
      <div className="grid items-start gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel>
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void take(e.dataTransfer.files[0]); }} className="grid min-h-52 cursor-pointer place-content-center justify-items-center gap-2 rounded-md border-4 border-dashed border-grout p-6 text-center focus-within:border-aubergine hover:border-ink"><input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void take(e.target.files?.[0])} /><b className="font-display text-xl">{file ? file.name : t('ارمي ملف CSV هنا، أو دوس تختاره', 'Drop a CSV here, or press to choose')}</b>{file ? <span className="text-ink-muted">{t(`${num(Math.max(0, file.text.trim().split(/\r?\n/).length - 1), l)} صف`, `${num(Math.max(0, file.text.trim().split(/\r?\n/).length - 1), l)} rows`)}</span> : null}</label>
          <Button className="mt-4" icon="upload" disabled={!file} busy={run.isPending} onClick={() => run.mutate()}>{t('ارفع الملف', 'Import the file')}</Button>
          {result ? <div className="mt-6 grid gap-5" aria-live="polite"><p className="font-display text-2xl font-bold">{t(`${num(result.created.length, l)} مسودة جاهزة، و${num(new Set(result.errors.map((e) => e.row)).size, l)} صف محتاج تعديل`, `${num(result.created.length, l)} drafts ready, ${num(new Set(result.errors.map((e) => e.row)).size, l)} rows need fixing`)}</p>{result.created.length ? <Link className="font-semibold underline" href={`/${c.base}/shipments`}>{t('شوف المسودات وأكّدها', 'See the drafts and confirm them')}</Link> : null}{result.errors.length ? <table className="w-full"><thead><tr className="text-sm text-ink-muted"><th className="text-start">{t('صف', 'Row')}</th><th className="text-start">{t('عمود', 'Column')}</th><th className="text-start">{t('المشكلة', 'Problem')}</th></tr></thead><tbody>{result.errors.map((e, i) => <tr key={i} className="border-t border-grout"><td className="py-2">{num(e.row, l)}</td><td><Code>{e.field}</Code></td><td>{e.message === 'prohibited_item' ? errorLabel('prohibited_item', l) : t('القيمة ناقصة أو مش بالشكل الصح', 'Missing, or not in the right form')}</td></tr>)}</tbody></table> : null}</div> : null}
        </Panel>
        <Panel title={t('الأعمدة', 'Columns')}><dl className="grid gap-3 text-sm">{([['category', categories.map((x) => `${x} (${categoryLabel(x, l)})`).join(l === 'ar' ? '، ' : ', ')], ['size', 'S, M, L'], ['weightG', t('الوزن بالجرام، لحد 8000', 'Weight in grams, up to 8000')], ['declaredValue, cod', t('بالجنيه، زي 650 أو 650.50', 'In pounds, such as 650 or 650.50')], ['deadline', t('وقت بصيغة ISO، زي \u20662027-01-10T21:00:00+02:00\u2069', 'ISO time, such as 2027-01-10T21:00:00+02:00')]] as const).map(([k, v]) => <div key={k}><dt><Code>{k}</Code></dt><dd className="text-ink-muted">{v}</dd></div>)}</dl><details className="mt-4"><summary className="cursor-pointer font-semibold">{t('أكواد النقط', 'Point codes')}</summary><ul className="mt-2 grid gap-1 text-sm">{items.map((p) => <li key={p.id} className="flex justify-between gap-3"><span>{name(p.id)}</span><Code>{p.id}</Code></li>)}</ul></details></Panel>
      </div>
    </>
  );
}
