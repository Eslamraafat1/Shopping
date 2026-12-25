'use client';
import { create } from 'qrcode';
import { Button, Code, Failed, Loading } from '@/components/ui/kit';
import { code128 } from '@/lib/barcode';
import { money, when } from '@/lib/format';
import { sizeShort } from '@/lib/labels';
import { useT } from '@/lib/t';
import { useApi } from '@/lib/use-api';
import { useCompany } from '../context';
import type { JourneyData, Profile, ShipmentRow } from './types';

export function Bars({ value }: { value: string }) {
  const widths = code128(value), total = widths.reduce((a, b) => a + b, 0);
  const starts = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0));
  return <svg viewBox={`0 0 ${total} 30`} preserveAspectRatio="none" className="h-20 w-full" role="img" aria-label={value}>{widths.map((w, i) => (i % 2 === 0 ? <rect key={i} x={starts[i]} width={w} height="30" fill="#000" /> : null))}</svg>;
}
export function Qr({ value, className = 'w-36' }: { value: string; className?: string }) {
  const { modules: m } = create(value, { errorCorrectionLevel: 'M' });
  let d = '';
  for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <svg viewBox={`-2 -2 ${m.size + 4} ${m.size + 4}`} className={className} role="img" aria-label="QR"><rect x="-2" y="-2" width={m.size + 4} height={m.size + 4} fill="#fff" /><path d={d} fill="#000" /></svg>;
}
/** 100 × 150 mm, black on white, with nothing private on it: no phone and no full address. */
export function Label({ id }: { id: string }) {
  const { l, t } = useT(), c = useCompany();
  const s = useApi<ShipmentRow>(`/shipments/${id}`), j = useApi<JourneyData>(`/shipments/${id}/journey`), p = useApi<Profile>(`/companies/${c.id}`);
  if (s.error) return <Failed error={s.error} />;
  if (!s.data || !j.data || !p.data) return <Loading />;
  const x = s.data;
  return (
    <div className="grid justify-items-center gap-6">
      <style>{'@media print{@page{size:100mm 150mm;margin:0}body{background:#fff}}'}</style>
      <div className="flex gap-3 print:hidden"><Button icon="print" onClick={() => print()}>{t('اطبع البوليصة', 'Print the label')}</Button></div>
      <article className="grid h-[150mm] w-[100mm] grid-rows-[auto_1fr_auto_auto] gap-3 bg-white p-[6mm] text-black print:border-0" style={{ border: '1px solid #999' }}>
        <header className="flex items-start justify-between gap-3 border-b-4 border-black pb-2"><div><p className="font-display text-2xl font-extrabold leading-tight">{p.data.branding?.displayName ?? p.data.name}</p><p className="text-xs">{t('بالمرّة: شبكة المشاوير اليومية', 'Belmarra: the network of everyday trips')}</p></div><span className="rounded-sm border-2 border-black px-2 font-display text-xl font-bold">{sizeShort(x.size, l)}</span></header>
        <div className="grid grid-cols-[1fr_auto] gap-3"><dl className="grid content-start gap-2"><div><dt className="text-xs">{t('إلى', 'To')}</dt><dd className="font-display text-2xl font-extrabold leading-tight">{j.data.to?.[l]}</dd><dd className="text-lg">{x.recipientFirstName}</dd></div><div><dt className="text-xs">{t('من', 'From')}</dt><dd className="font-semibold">{j.data.from?.[l]}</dd></div><div><dt className="text-xs">{t('قبل', 'Before')}</dt><dd className="font-semibold">{when(x.deadline, l)}</dd></div></dl><Qr value={`${location.origin}/${l}/track/${x.code}`} className="w-[32mm]" /></div>
        <div className="grid grid-cols-2 border-y-2 border-black py-2 text-center"><div><p className="text-xs">{t('كاش عند التسليم', 'Cash on delivery')}</p><p className="font-display text-xl font-bold">{x.cod ? money(x.cod, l) : t('مدفوع', 'Paid')}</p></div><div className="border-s-2 border-black"><p className="text-xs">{t('رقم الختم', 'Seal number')}</p><p className="text-xl font-bold">{j.data.seal ? <Code>{j.data.seal.number}</Code> : '__________'}</p></div></div>
        <footer className="grid justify-items-center gap-1"><Bars value={x.code} /><p className="font-mono text-lg tracking-[0.25em]" dir="ltr">{x.code}</p></footer>
      </article>
    </div>
  );
}
