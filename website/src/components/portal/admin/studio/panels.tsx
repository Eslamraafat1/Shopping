'use client';
import { useDeferredValue, useId, useState } from 'react';
import { stations } from '@/components/home/stations';
import { Icon } from '@/components/ui/icon';
import { Button, Dialog, FilePick, Tag, toast } from '@/components/ui/kit';
import { api, fileToBase64 } from '@/lib/api';
import { num, when } from '@/lib/format';
import { colourReads, contrast, wordKey, type ColourKey, type FactKey, type LivePic, type SiteLive } from '@/lib/site-live';
import { useT } from '@/lib/t';
import { useAction } from '@/lib/use-api';
import { current, type Catalogue } from './frame';
import { without, type Desk } from './index';

type P = { draft: SiteLive; put: (f: (d: SiteLive) => SiteLive) => void };
const area = 'w-full rounded-md border-2 border-grout bg-surface p-3 leading-relaxed focus:border-aubergine focus:outline-none';
const flat = (s: string): string => s.toLowerCase().replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

export function Words({ cat, draft, put, pick, onPick }: P & { cat: Catalogue; pick: string | null; onPick: (key: string | null) => void }) {
  const { l, t } = useT(), id = useId(), [q, setQ] = useState(''), wanted = flat(useDeferredValue(q).trim()), one = pick ? cat.words.find(([a, b]) => wordKey(a, b) === pick) : undefined;
  if (one && pick) {
    const [ar, en] = current(draft, pick, one[0], one[1]), set = (a: string, b: string): void => put((d) => ({ ...d, words: a === one[0] && b === one[1] ? without(d.words, pick) : { ...d.words, [pick]: [a, b] } }));
    return (
      <div className="grid gap-5"><button type="button" onClick={() => onPick(null)} className="inline-flex min-h-11 items-center gap-2 justify-self-start font-semibold underline"><Icon name="search" />{t('دوّر على جملة تانية', 'Find another text')}</button>
        <label className="grid gap-2 font-semibold" htmlFor={`${id}ar`}>{t('بالعربي', 'Arabic')}<textarea id={`${id}ar`} dir="rtl" lang="ar" rows={Math.min(9, 3 + Math.floor(ar.length / 45))} maxLength={6000} value={ar} onChange={(e) => set(e.target.value, en)} className={`${area} text-lg font-normal`} /></label>
        <label className="grid gap-2 font-semibold" htmlFor={`${id}en`}>{t('بالإنجليزي', 'English')}<textarea id={`${id}en`} dir="ltr" lang="en" rows={Math.min(9, 3 + Math.floor(en.length / 45))} maxLength={6000} value={en} onChange={(e) => set(ar, e.target.value)} className={`${area} text-lg font-normal`} /></label>
        {ar.trim() && en.trim() ? null : <p role="alert" className="font-semibold text-bad">{t('لازم الجملة تتكتب باللغتين قبل النشر.', 'Both languages are needed before publishing.')}</p>}
        <p className="text-sm text-ink-muted">{t('الجملة بتتغيّر في كل مكان مكتوبة فيه على الموقع.', 'The text changes everywhere it appears on the site.')}</p>
        {ar !== one[0] || en !== one[1] ? <Button tone="line" icon="refund" onClick={() => set(one[0], one[1])}>{t('رجّع الجملة الأصلية', 'Bring back the original')}</Button> : null}
      </div>
    );
  }
  const found = cat.words.filter(([a, b]) => { const [x, y] = current(draft, wordKey(a, b), a, b); return !wanted || flat(`${x} ${y}`).includes(wanted); }), i = l === 'ar' ? 0 : 1;
  return (
    <div><label className="block"><span className="font-semibold">{t(`دوّر في ${num(cat.words.length, l)} جملة`, `Search ${num(cat.words.length, l)} texts`)}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('اكتب كلمة من الجملة', 'Type a word from the text')} className={`${area} mt-2 min-h-12`} /></label>
      <ul className="mt-4 divide-y divide-grout">{found.slice(0, 40).map(([a, b]) => { const k = wordKey(a, b), v = current(draft, k, a, b); return <li key={k}><button type="button" onClick={() => onPick(k)} className="flex w-full items-start justify-between gap-3 px-1 py-3 text-start hover:bg-grout/40"><span className="line-clamp-2">{v[i]}</span>{draft.words[k] ? <Tag tone="ok">{t('معدّلة', 'Changed')}</Tag> : null}</button></li>; })}</ul>
      {found.length === 0 ? <p className="py-6 text-ink-muted">{t('مفيش جملة فيها الكلمة دي.', 'No text contains that word.')}</p> : found.length > 40 ? <p className="py-3 text-sm text-ink-muted">{t(`وكمان ${num(found.length - 40, l)}. اكتب كلمة عشان تقرّب.`, `And ${num(found.length - 40, l)} more. Type a word to narrow it down.`)}</p> : null}</div>
  );
}

export function Pictures({ cat, draft, put, pick, onPick }: P & { cat: Catalogue; pick: string | null; onPick: (name: string | null) => void }) {
  const { t } = useT(), id = useId(), one = cat.pics.find((p) => p.name === pick), src = (p: Catalogue['pics'][number]): string => (draft.pics[p.name] ? `/api/site-image/${draft.pics[p.name]!.id}/480` : `/images/${p.name}-${p.small}.webp`);
  const send = useAction((f: File) => fileToBase64(f).then((image) => api<LivePic>('POST', '/admin/site/images', { image })), t('الصورة ركبت. شوفها في الموقع جنبك.', 'The picture is in place. See it on the site beside you.'), (r) => { if (pick) put((d) => ({ ...d, pics: { ...d.pics, [pick]: r } })); });
  if (one) return (
    <div className="grid gap-5"><button type="button" onClick={() => onPick(null)} className="inline-flex min-h-11 items-center gap-2 justify-self-start font-semibold underline"><Icon name="search" />{t('كل الصور', 'Every picture')}</button>
      <span role="img" aria-label={t('الصورة دلوقتي', 'The picture now')} className="block h-64 rounded-md bg-bg bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${src(one)})` }} />
      <div className="grid gap-2"><label htmlFor={id} className="font-semibold">{t('حط صورة مكانها', 'Put another in its place')}</label><FilePick key={draft.pics[one.name]?.id ?? 'first'} id={id} accept="image/jpeg,image/png,image/webp" disabled={send.isPending} onFile={(f) => { if (!f) return; if (f.size > 15_000_000) { toast(t('الصورة أكبر من ١٥ ميجا. صغّرها شوية.', 'That picture is over 15 MB. Make it smaller.'), true); return; } send.mutate(f); }} /><p className="text-sm text-ink-muted">{t(`أحسن مقاس: حوالي ${one.w} × ${one.h}. استخدم صور من حقك.`, `Best size: about ${one.w} × ${one.h}. Use pictures you have the right to.`)}</p></div>
      {draft.pics[one.name] ? <Button tone="line" icon="refund" onClick={() => put((d) => ({ ...d, pics: without(d.pics, one.name) }))}>{t('رجّع الصورة الأصلية', 'Bring back the original')}</Button> : null}</div>
  );
  return <div><p className="mb-4 text-ink-muted">{t('دوس على صورة في الموقع، أو اختار من هنا. الرسومات المتحركة والتلاتية الأبعاد مش صور، فمش هتلاقيها هنا.', 'Click a picture on the site, or choose one here. Moving and 3D drawings are not pictures, so they are not listed.')}</p><ul className="grid grid-cols-3 gap-2">{cat.pics.map((p) => <li key={p.name}><button type="button" onClick={() => onPick(p.name)} aria-label={p.name} className="relative block aspect-square w-full overflow-hidden rounded-md bg-bg hover:ring-4 hover:ring-mango"><span aria-hidden className="absolute inset-0 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${src(p)})` }} />{draft.pics[p.name] ? <i aria-hidden className="absolute end-1.5 top-1.5 size-4 rounded-full border-2 border-ink bg-pistachio" /> : null}</button></li>)}</ul></div>;
}

const base: Record<ColourKey, [string, string, string]> = { aubergine: ['#6a1b52', 'الباذنجاني: الأزرار الأساسية', 'Aubergine: main buttons'], mango: ['#ffa91f', 'المانجا: اللون المميز', 'Mango: the signature colour'], sky: ['#1fa9d6', 'السما: البراندات', 'Sky: brands'], pistachio: ['#a3cb4b', 'الفستق: شركات الشحن', 'Pistachio: shipping companies'] };
export const palettes: [string, string, Record<ColourKey, string>][] = [
  ['الأصلي', 'Original', { aubergine: '#6a1b52', mango: '#ffa91f', sky: '#1fa9d6', pistachio: '#a3cb4b' }], ['النيل', 'The Nile', { aubergine: '#0f4c5c', mango: '#f2b134', sky: '#4fb3bf', pistachio: '#9cc069' }],
  ['الغروب', 'Sunset', { aubergine: '#8c2f39', mango: '#ff9f5a', sky: '#7fa9e0', pistachio: '#e3c567' }], ['التوت', 'Berry', { aubergine: '#4a2a82', mango: '#ffb3c1', sky: '#8fb8ff', pistachio: '#c5dd7a' }],
];
export function Colours({ draft, put }: P) {
  const { l, t } = useT(), i = l === 'ar' ? 1 : 2, keys = Object.keys(base) as ColourKey[], value = (k: ColourKey): string => draft.colours[k] ?? base[k][0];
  const set = (c: Partial<Record<ColourKey, string>>): void => put((d) => ({ ...d, colours: Object.fromEntries(Object.entries({ ...d.colours, ...c }).filter(([k, v]) => v !== base[k as ColourKey][0])) }));
  return (
    <div className="grid gap-7"><fieldset><legend className="mb-3 font-semibold">{t('مجموعات جاهزة', 'Ready sets')}</legend><div className="grid grid-cols-2 gap-3">{palettes.map(([ar, en, c]) => { const on = keys.every((k) => value(k) === c[k]); return <button key={en} type="button" aria-pressed={on} onClick={() => set(c)} className={`overflow-hidden rounded-md border-2 text-start ${on ? 'border-ink' : 'border-grout hover:border-ink'}`}><span aria-hidden className="grid h-12 grid-cols-4">{keys.map((k) => <i key={k} style={{ background: c[k] }} />)}</span><span className="block px-3 py-2 font-semibold">{l === 'ar' ? ar : en}</span></button>; })}</div></fieldset>
      {keys.map((k) => { const v = value(k), ok = colourReads(k, v); return <label key={k} className="grid grid-cols-[4.5rem_1fr] items-center gap-4"><input type="color" value={v} onChange={(e) => set({ [k]: e.target.value })} className="h-16 w-full cursor-pointer rounded-md border-2 border-ink bg-surface p-1" /><span><b className="block">{base[k][i]}</b>{ok ? <Tag tone="ok">{t('الكلام واضح عليه', 'Text on it is clear')}</Tag> : <span role="alert" className="font-semibold text-bad">{t(`الكلام عليه صعب يتقري (${num(contrast(v, k === 'aubergine' ? '#ffffff' : '#2b0f25'), l, 1)} من ٤٫٥). اختار ${k === 'aubergine' ? 'أغمق' : 'أفتح'}.`, `Text on it is hard to read (${num(contrast(v, k === 'aubergine' ? '#ffffff' : '#2b0f25'), l, 1)} of 4.5). Choose a ${k === 'aubergine' ? 'darker' : 'lighter'} one.`)}</span>}</span></label>; })}
      <p className="text-sm text-ink-muted">{t('الوضع الليلي بياخد درجة أفتح لوحده. الرسومات والصور بتفضل بألوانها.', 'The dark theme takes a paler step by itself. Drawings and pictures keep their own colours.')}</p></div>
  );
}

const facts: [FactKey, string, string, 'ltr' | 'rtl' | null, string?][] = [['phone', 'التليفون', 'Phone', 'ltr', '+20 10…'], ['whatsapp', 'واتساب', 'WhatsApp', 'ltr', '+20 10…'], ['email', 'الإيميل', 'Email', 'ltr', 'hello@…'], ['addressAr', 'العنوان بالعربي', 'Address in Arabic', 'rtl'], ['addressEn', 'العنوان بالإنجليزي', 'Address in English', 'ltr'], ['facebook', 'فيسبوك', 'Facebook', 'ltr', 'https://'], ['instagram', 'إنستجرام', 'Instagram', 'ltr', 'https://'], ['tiktok', 'تيك توك', 'TikTok', 'ltr', 'https://'], ['linkedin', 'لينكد إن', 'LinkedIn', 'ltr', 'https://'], ['android', 'التطبيق على Google Play', 'App on Google Play', 'ltr', 'https://'], ['ios', 'التطبيق على App Store', 'App on the App Store', 'ltr', 'https://'], ['entityAr', 'اسم الشركة القانوني بالعربي', 'Legal name in Arabic', 'rtl'], ['entityEn', 'اسم الشركة القانوني بالإنجليزي', 'Legal name in English', 'ltr'], ['register', 'رقم السجل التجاري', 'Commercial register', 'ltr'], ['tax', 'الرقم الضريبي', 'Tax number', 'ltr']];
export function Facts({ draft, put }: P) {
  const { l, t } = useT(), id = useId(), bad = (k: FactKey, v: string): boolean => v !== '' && ((/^(facebook|instagram|tiktok|linkedin|ios|android)$/.test(k) && !/^https:\/\/\S+$/.test(v)) || (k === 'email' && !/^\S+@\S+\.\S+$/.test(v)) || (/^(phone|whatsapp)$/.test(k) && !/^[+\d\s()-]{6,25}$/.test(v)));
  return <div className="grid gap-4"><p className="text-ink-muted">{t('بتظهر في «كلّمنا» وآخر كل صفحة والصفحات القانونية بعد النشر. سيب اللي مش جاهز فاضي.', 'They appear on Contact, in the footer and on the legal pages after publishing. Leave empty what is not ready.')}</p>{facts.map(([k, ar, en, dir, hint]) => { const v = draft.facts[k] ?? '', wrong = bad(k, v); return <div key={k} className="grid gap-1.5"><label htmlFor={id + k} className="font-semibold">{l === 'ar' ? ar : en}</label><input id={id + k} dir={dir ?? undefined} value={v} maxLength={300} placeholder={hint} aria-invalid={wrong || undefined} aria-describedby={wrong ? `${id}${k}-w` : undefined} onChange={(e) => { const x = e.target.value; put((d) => ({ ...d, facts: x ? { ...d.facts, [k]: x } : without(d.facts, k) })); }} className={`${area} min-h-11 py-2 aria-invalid:border-bad`} />{wrong ? <p id={`${id}${k}-w`} className="text-sm text-bad">{t('الشكل ده مش مظبوط. اللينكات بتبدأ بـ https://', 'That does not look right. Links start with https://')}</p> : null}</div>; })}</div>;
}
export function Stops({ draft, put, go }: P & { go: () => void }) {
  const { t } = useT();
  return <div><p className="mb-4 text-ink-muted">{t('محطات الصفحة الرئيسية. اقفل أي محطة مش عايزها دلوقتي، وترجع بضغطة. أول وآخر محطة ثابتين.', 'The stops of the home page. Close any you do not want for now, and reopen it with a tap. The first and last always stay.')}</p><ol className="relative grid before:absolute before:inset-y-6 before:start-[1.05rem] before:w-2 before:rounded-full before:bg-mango">{stations.map(([id, ar, en], i) => { const fixed = i === 0 || i === stations.length - 1, off = draft.hidden.includes(id); return <li key={id}><label className={`relative flex min-h-12 items-center gap-4 rounded-md px-1.5 text-lg font-semibold ${fixed ? '' : 'cursor-pointer hover:bg-grout/40'} ${off ? 'text-ink-muted line-through' : ''}`}><input type="checkbox" checked={!off} disabled={fixed} onChange={() => { go(); put((d) => ({ ...d, hidden: off ? d.hidden.filter((x) => x !== id) : [...d.hidden, id] })); }} className="peer sr-only" /><i aria-hidden className={`z-10 size-6 shrink-0 rounded-full border-[5px] border-ink peer-focus-visible:outline-3 peer-focus-visible:outline-aubergine ${off ? 'bg-surface' : 'bg-pistachio'}`} />{t(ar, en)}</label></li>; })}</ol></div>;
}
export function Versions({ desk, busy }: { desk: Desk; busy: boolean }) {
  const { l, t } = useT(), [ask, setAsk] = useState<string | null>(null), back = useAction((id: string) => api('POST', `/admin/site/versions/${id}/restore`), t('النسخة رجعت', 'The version is back'), () => location.reload());
  if (desk.versions.length === 0) return <p className="text-ink-muted">{t('لسه محدش نشر تعديل. كل نشر بيتحفظ هنا، وتقدر ترجع لأي نسخة.', 'Nothing has been published yet. Every publication is kept here, and any of them can be put back.')}</p>;
  return <><ol className="divide-y divide-grout">{desk.versions.map((v, i) => <li key={v.id} className="flex items-center justify-between gap-3 py-3"><span><b>{when(v.at, l)}</b><span className="block text-sm text-ink-muted">{v.by ?? '—'}{t('، ', ', ')}{t(`${num(v.words, l)} جملة و${num(v.pics, l)} صورة`, `${v.words} texts, ${v.pics} pictures`)}</span></span>{i === 0 ? <Tag tone="ok">{t('المنشورة', 'Live')}</Tag> : <Button tone="line" onClick={() => setAsk(v.id)}>{t('رجّعها', 'Restore')}</Button>}</li>)}</ol>
    <Dialog open={ask !== null} onClose={() => setAsk(null)} title={t('ترجّع النسخة دي؟', 'Put this version back?')}><p>{busy ? t('عندك تعديلات لسه ما اتنشرتش، وهتضيع. الموقع هيتغيّر قدام الناس على طول.', 'You have unpublished changes, and they will be lost. Visitors see the change at once.') : t('الموقع هيتغيّر قدام الناس على طول. والنسخة الحالية بتفضل محفوظة هنا.', 'Visitors see the change at once. The present version stays in this list.')}</p><Button busy={back.isPending} onClick={() => { if (ask) back.mutate(ask); }}>{t('رجّعها', 'Restore')}</Button></Dialog></>;
}
