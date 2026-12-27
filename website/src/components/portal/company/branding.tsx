'use client';
import { useState } from 'react';
import { Button, CopyButton, Failed, Field, FilePick, Loading, Panel } from '@/components/ui/kit';
import { useMounted } from '@/components/ui/switches';
import { StateLine } from '@/components/ui/state-line';
import { api, fileToBase64 } from '@/lib/api';
import { inkOn } from '@/lib/color';
import { useT } from '@/lib/t';
import { useAction, useApi, usePoints } from '@/lib/use-api';
import { useCompany } from '../context';
import { PageHead } from '../shell';
import { PlanNote } from './plan-note';
import type { Profile } from './types';

export function Branding() { const c = useCompany(), q = useApi<Profile>(`/companies/${c.id}`); return q.error ? <Failed error={q.error} /> : !q.data ? <Loading /> : <Studio p={q.data} />; }
function Studio({ p }: { p: Profile }) {
  const { l, t } = useT(), c = useCompany(), b = p.branding, [v, set] = useState({ displayName: b?.displayName ?? p.name, color: b?.color ?? '#6A1B52', messageAr: b?.messageAr ?? '', messageEn: b?.messageEn ?? '' }), [stamp, setStamp] = useState(0);
  const save = useAction(() => api('PUT', `/companies/${c.id}/branding`, { displayName: v.displayName, color: v.color, ...(v.messageAr ? { messageAr: v.messageAr } : {}), ...(v.messageEn ? { messageEn: v.messageEn } : {}) }), t('كل شحنة هتطلع بالشكل ده', 'Every parcel now looks like this'));
  const logo = useAction(async (f: File) => api('PUT', `/companies/${c.id}/logo`, { image: await fileToBase64(f) }), t('اللوجو اترفع', 'Logo uploaded'), () => setStamp((x) => x + 1));
  const ink = inkOn(v.color), hasLogo = Boolean(b?.logoKey) || stamp > 0;
  const mark = hasLogo ? <img src={`/api/logo/${c.id}?v=${stamp}`} alt={v.displayName} className="max-h-10 max-w-40 object-contain" /> : <b className="font-display text-2xl font-extrabold">{v.displayName || '…'}</b>; // eslint-disable-line @next/next/no-img-element
  return (
    <>
      <PageHead title={t('اسمك على كل حاجة', 'Your name on everything')} lead={t('العميل بيشوف اسمك في الرسالة وعلى البوليصة، وشكلك كله في صفحة التتبع.', 'Buyers see your name in the message and on the label, and your whole look on the tracking page.')} />
      {p.plan.can.branding ? null : <div className="mb-6"><PlanNote>{t('باقتك بتعرض اسمك بس. اللون واللوجو والرسالة بيظهروا مع باقة فيها هوية.', 'Your plan shows your name only. The colour, logo and message appear with a plan that includes branding.')}</PlanNote></div>}
      <div className="grid items-start gap-8 xl:grid-cols-[1fr_1.4fr]">
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-5 rounded-md border-2 border-grout bg-surface p-5">
          <Field label={t('الاسم اللي العميل يشوفه', 'The name buyers see')}>{(x) => <input {...x} required maxLength={60} value={v.displayName} onChange={(e) => set({ ...v, displayName: e.target.value })} />}</Field>
          <Field label={t('لونك', 'Your colour')}>{(x) => <span className="flex gap-2"><input type="color" aria-label={t('اختار اللون', 'Pick a colour')} value={v.color} onChange={(e) => set({ ...v, color: e.target.value })} className="h-11 w-16 cursor-pointer rounded-md border-2 border-grout bg-surface p-1" /><input {...x} dir="ltr" pattern="#[0-9a-fA-F]{6}" value={v.color} onChange={(e) => set({ ...v, color: e.target.value })} /></span>}</Field>
          <Field label={t('اللوجو', 'Logo')} hint={t('PNG أو JPG، والخلفية الشفافة أحلى.', 'PNG or JPG; a transparent background looks best.')}>{(x) => <FilePick {...x} accept="image/png,image/jpeg,image/webp" disabled={logo.isPending} onFile={(f) => { if (f) logo.mutate(f); }} />}</Field>
          <Field label={t('رسالة منك (عربي)', 'Your message, in Arabic')} hint={t('بتظهر في صفحة التتبع.', 'Shown on the tracking page.')}>{(x) => <textarea {...x} rows={2} maxLength={200} dir="rtl" value={v.messageAr} onChange={(e) => set({ ...v, messageAr: e.target.value })} />}</Field>
          <Field label={t('رسالة منك (إنجليزي)', 'Your message, in English')}>{(x) => <textarea {...x} rows={2} maxLength={200} dir="ltr" value={v.messageEn} onChange={(e) => set({ ...v, messageEn: e.target.value })} />}</Field>
          <Button type="submit" busy={save.isPending}>{t('احفظ الشكل', 'Save the look')}</Button>
        </form>
        <div className="grid gap-6" aria-label={t('معاينة', 'Preview')}>
          <figure><figcaption className="mb-2 text-sm text-ink-muted">{t('صفحة التتبع', 'Tracking page')}</figcaption><div className="overflow-hidden rounded-md border-2 border-grout bg-surface"><div className="flex min-h-20 items-center justify-between px-6 py-4" style={{ background: v.color, color: ink }}>{mark}<span className="text-sm">{t('تتبع الشحنة', 'Track your parcel')}</span></div><div className="grid gap-4 p-6"><p className="font-display text-3xl font-extrabold">{t('أوردرك في السكة', 'Your order is on its way')}</p><StateLine state="in_transit" big />{(l === 'ar' ? v.messageAr : v.messageEn) ? <p className="border-s-8 bg-bg p-4" style={{ borderColor: v.color }}>{l === 'ar' ? v.messageAr : v.messageEn}</p> : null}</div></div></figure>
          <div className="grid gap-6 md:grid-cols-2">
            <figure><figcaption className="mb-2 text-sm text-ink-muted">{t('شريط الطرد والختم', 'Parcel tape and seal')}</figcaption><div className="relative h-52 overflow-hidden rounded-md bg-[#C9A27A]"><div className="absolute inset-x-0 top-1/2 flex h-16 -translate-y-1/2 items-center gap-8 overflow-hidden whitespace-nowrap px-4 font-display text-xl font-extrabold" style={{ background: v.color, color: ink }} aria-hidden>{Array.from({ length: 6 }, (_, i) => <span key={i}>{v.displayName}</span>)}</div><span className="absolute start-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-dashed bg-white text-center text-xs font-bold text-[#2B0F25] rtl:translate-x-1/2" style={{ borderColor: v.color }}>SEAL<br />BM-100001</span></div></figure>
            <figure><figcaption className="mb-2 text-sm text-ink-muted">{t('الرسالة اللي بتوصل', 'The message they get')}</figcaption><div className="grid h-52 content-end rounded-md bg-bg p-4"><p className="rounded-md rounded-es-none bg-surface p-4 shadow-[0_2px_0_var(--grout)]">{t(`أوردرك من ${v.displayName} اتأكد. من اللينك تتابعه، وتلاقي كود الاستلام: ماتقولوش غير وإنت بتستلم.`, `Your order from ${v.displayName} is confirmed. Follow it from the link, where you will find your handover code: share it only when you collect.`)}</p></div></figure>
          </div>
        </div>
      </div>
    </>
  );
}
export function Widget() {
  const { l, t } = useT(), c = useCompany(), { items, name, loading } = usePoints(), p = useApi<Profile>(`/companies/${c.id}`), [from, setFrom] = useState(''), [lang, setLang] = useState<'ar' | 'en'>(l);
  const mounted = useMounted(), origin = from || items[0]?.id || '', color = p.data?.branding?.color ?? '#6A1B52';
  const code = `<div data-belmarra-from="${origin}" data-lang="${lang}" data-color="${color}"></div>\n<script async src="${mounted ? location.origin : ''}/widget.js"></script>`;
  if (loading || p.isPending) return <Loading />;
  return (
    <>
      <PageHead title={t('«يوصل النهارده» في متجرك', '“Arrives today” in your shop')} lead={t('العميل بيختار أقرب نقطة ليه، والرد بييجي من المشاوير اللي على الشبكة فعلًا. لو مش هينفع النهارده، بيقوله كده بصراحة.', 'The buyer picks their nearest point and the answer comes from trips really on the network. If today will not work, it says so.')} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title={t('الكود', 'The code')}><div className="grid gap-4"><Field label={t('بتسلّم الشحنات فين؟', 'Where do you hand parcels over?')}>{(x) => <select {...x} value={origin} onChange={(e) => setFrom(e.target.value)}>{items.map((i) => <option key={i.id} value={i.id}>{name(i.id)}</option>)}</select>}</Field><Field label={t('لغة المتجر', 'Shop language')}>{(x) => <select {...x} value={lang} onChange={(e) => setLang(e.target.value as 'ar' | 'en')}><option value="ar">العربية</option><option value="en">English</option></select>}</Field><pre tabIndex={0} dir="ltr" className="overflow-x-auto rounded-md bg-bg p-4 text-sm">{code}</pre><CopyButton value={code} label={t('انسخ الكود', 'Copy the code')} /><p className="text-sm text-ink-muted">{t('حطّه في صفحة المنتج. مابيحفظش أي بيانات عن عميلك.', 'Paste it into your product page. It stores nothing about your buyer.')}</p></div></Panel>
        <Panel title={t('زي ما هيظهر', 'How it looks')} line="sky">{origin ? <iframe key={`${origin}${lang}${color}`} title={t('معاينة الأداة', 'Widget preview')} className="h-64 w-full rounded-md border-2 border-grout bg-white" src={`/widget-preview.html?from=${encodeURIComponent(origin)}&lang=${lang}&color=${encodeURIComponent(color)}`} /> : null}</Panel>
      </div>
    </>
  );
}
