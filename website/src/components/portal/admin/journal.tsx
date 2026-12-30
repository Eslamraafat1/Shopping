'use client';
import { useId, useState } from 'react';
import { Markdown } from '@/components/pages/markdown';
import { Button, Choice, Dialog, Empty, Failed, Field, FilePick, Loading, Tag } from '@/components/ui/kit';
import { api, fileToBase64, type Json } from '@/lib/api';
import type { LivePic } from '@/lib/site-live';
import { useT } from '@/lib/t';
import { useAction, useApi } from '@/lib/use-api';
import type { listArticles } from '@/server/site';
import { PageHead } from '../shell';

type Lists = Json<Awaited<ReturnType<typeof listArticles>>>;
type Piece = { slug: string; topic: 'commuter' | 'brand' | 'carrier' | 'everyone'; titleAr: string; titleEn: string; answerAr: string; answerEn: string; bodyAr: string; bodyEn: string; imageId: string | null; published: boolean; fresh?: boolean };
const blank: Piece = { slug: '', topic: 'everyone', titleAr: '', titleEn: '', answerAr: '', answerEn: '', bodyAr: '', bodyEn: '', imageId: null, published: false, fresh: true };
const paint = { commuter: '#ffa91f', brand: '#1fa9d6', carrier: '#a4cf3f', everyone: '#f0a4d3' } as const;
const slugOf = (s: string): string => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');

export function Journal() {
  const { l, t } = useT(), q = useApi<Lists>('/admin/articles'), cat = useApi<{ articles: Record<string, [string, string]> }>('/admin/site/catalogue'), [open, setOpen] = useState<Piece | null>(null), [ask, setAsk] = useState<string | null>(null);
  const drop = useAction((slug: string) => api('DELETE', `/admin/articles/${slug}`), t('اتمسحت', 'Deleted'), () => setAsk(null));
  if (q.error) return <Failed error={q.error} />;
  if (!q.data || !cat.data) return <Loading />;
  if (open) return <Desk key={open.slug} piece={open} onClose={() => setOpen(null)} />;
  const topic = { commuter: t('للي ماشي', 'For commuters'), brand: t('للبراندات', 'For brands'), carrier: t('لشركات الشحن', 'For shipping companies'), everyone: t('للكل', 'For everyone') };
  const rows = [...q.data.own.map((a) => ({ ...a, own: true })), ...q.data.builtIn.map((a) => ({ ...a, own: false, published: true, imageId: null, bodyAr: cat.data.articles[a.slug]?.[0] ?? '', bodyEn: cat.data.articles[a.slug]?.[1] ?? '' }))];
  return (
    <>
      <PageHead title={t('الجرنال', 'The journal')} lead={t('اكتب مقالة جديدة، أو عدّل أي مقالة موجودة. بتظهر على الموقع أول ما تنشرها.', 'Write a new article, or change any that is there. It appears on the website as soon as you publish.')}><Button icon="add" onClick={() => setOpen(blank)}>{t('مقالة جديدة', 'New article')}</Button></PageHead>
      {rows.length === 0 ? <Empty title={t('مفيش مقالات', 'No articles')} /> : <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">{rows.map((a) => <li key={a.slug} className="flex flex-col rounded-xl bg-surface"><span aria-hidden className="h-4 rounded-t-xl" style={{ background: paint[a.topic] }} /><div className="flex flex-1 flex-col p-5"><p className="flex items-center justify-between gap-3 text-sm font-semibold">{topic[a.topic]}<Tag tone={a.published ? 'ok' : 'plain'}>{a.published ? t('منشورة', 'Published') : t('مسودة', 'Draft')}</Tag></p><h2 className="mt-2 text-2xl font-extrabold leading-snug">{l === 'ar' ? a.titleAr : a.titleEn}</h2><p className="mb-5 mt-2 line-clamp-3 text-ink-muted">{l === 'ar' ? a.answerAr : a.answerEn}</p><div className="mt-auto flex flex-wrap gap-2"><Button tone="line" icon="brush" onClick={() => setOpen({ slug: a.slug, topic: a.topic, titleAr: a.titleAr, titleEn: a.titleEn, answerAr: a.answerAr, answerEn: a.answerEn, bodyAr: a.bodyAr, bodyEn: a.bodyEn, imageId: a.imageId, published: a.published })}>{t('عدّل', 'Edit')}</Button>{a.own ? <Button tone="quiet" onClick={() => setAsk(a.slug)}>{cat.data.articles[a.slug] ? t('رجّع الأصلية', 'Bring back the original') : t('امسح', 'Delete')}</Button> : null}</div></div></li>)}</ul>}
      <Dialog open={ask !== null} onClose={() => setAsk(null)} title={t('متأكد؟', 'Are you sure?')}><p>{ask && cat.data.articles[ask] ? t('تعديلاتك على المقالة دي هتتمسح، والمقالة الأصلية هترجع.', 'Your changes to this article are deleted, and the original comes back.') : t('المقالة هتتمسح نهائي.', 'The article is deleted for good.')}</p><Button tone="bad" busy={drop.isPending} onClick={() => { if (ask) drop.mutate(ask); }}>{t('أيوه', 'Yes')}</Button></Dialog>
    </>
  );
}
function Desk({ piece, onClose }: { piece: Piece; onClose: () => void }) {
  const { l, t } = useT(), id = useId(), [v, setV] = useState(piece), [lang, setLang] = useState<'ar' | 'en'>(l), put = (x: Partial<Piece>): void => setV((o) => ({ ...o, ...x })), k = lang === 'ar' ? 'Ar' : 'En', dir = lang === 'ar' ? 'rtl' : 'ltr', slug = piece.fresh ? slugOf(v.slug || v.titleEn) : piece.slug;
  const save = useAction((published: boolean) => api('PUT', `/admin/articles/${slug}`, { topic: v.topic, titleAr: v.titleAr, titleEn: v.titleEn, answerAr: v.answerAr, answerEn: v.answerEn, bodyAr: v.bodyAr, bodyEn: v.bodyEn, imageId: v.imageId, published }), t('اتحفظت', 'Saved'), onClose), send = useAction((f: File) => fileToBase64(f).then((image) => api<LivePic>('POST', '/admin/site/images', { image })), undefined, (r) => put({ imageId: r.id }));
  const left = [v.titleAr.trim().length < 3 || v.titleEn.trim().length < 3 ? t('العنوان', 'title') : '', v.answerAr.trim().length < 10 || v.answerEn.trim().length < 10 ? t('الخلاصة', 'summary') : '', v.bodyAr.trim().length < 20 || v.bodyEn.trim().length < 20 ? t('النص', 'text') : ''].filter(Boolean);
  return (
    <>
      <PageHead title={piece.fresh ? t('مقالة جديدة', 'New article') : l === 'ar' ? piece.titleAr : piece.titleEn}><Button tone="quiet" onClick={onClose}>{t('اقفل من غير حفظ', 'Close without saving')}</Button><Button tone="line" busy={save.isPending} disabled={left.length > 0 || !slug} onClick={() => save.mutate(false)}>{t('احفظ مسودة', 'Save as draft')}</Button><Button busy={save.isPending} disabled={left.length > 0 || !slug} onClick={() => save.mutate(true)}>{t('انشر', 'Publish')}</Button></PageHead>
      {left.length ? <p className="mb-5 font-semibold text-warn">{t(`ناقص باللغتين: ${left.join('، ')}`, `Still needed in both languages: ${left.join(', ')}`)}</p> : null}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="grid gap-5 rounded-xl bg-surface p-5 md:p-7">
          <Choice label={t('بتكتب بأنهي لغة؟', 'Which language are you writing?')} value={lang} onChange={setLang} options={[['ar', 'العربية'], ['en', 'English']]} />
          <Field label={t('العنوان', 'Title')}>{(p) => <input {...p} dir={dir} maxLength={160} value={v[`title${k}`]} onChange={(e) => put({ [`title${k}`]: e.target.value })} />}</Field>
          <Field label={t('الخلاصة', 'Summary')} hint={t('الإجابة في جملة أو اتنين. بتظهر في أول المقالة.', 'The answer in a sentence or two, shown first.')}>{(p) => <textarea {...p} dir={dir} rows={3} maxLength={600} value={v[`answer${k}`]} onChange={(e) => put({ [`answer${k}`]: e.target.value })} />}</Field>
          <Field label={t('النص', 'Text')} hint={t('سطر فاضي بين الفقرات. ## قبل العنوان، و- قبل كل نقطة، و**كلمة** عشان تبقى عريضة.', 'An empty line between paragraphs. ## before a heading, - before each point, and **word** for bold.')}>{(p) => <textarea {...p} dir={dir} rows={18} maxLength={60_000} value={v[`body${k}`]} onChange={(e) => put({ [`body${k}`]: e.target.value })} />}</Field>
          <Choice label={t('لمين؟', 'For whom?')} value={v.topic} onChange={(topic) => put({ topic })} options={[['everyone', t('للكل', 'Everyone')], ['commuter', t('للي ماشي', 'Commuters')], ['brand', t('للبراندات', 'Brands')], ['carrier', t('لشركات الشحن', 'Shipping companies')]]} />
          <div className="grid gap-2"><label htmlFor={id} className="font-semibold">{t('الصورة', 'Picture')}</label><FilePick id={id} accept="image/jpeg,image/png,image/webp" disabled={send.isPending} onFile={(f) => { if (f) send.mutate(f); }} /></div>
          {piece.fresh ? <Field label={t('عنوان الصفحة على النت', 'Address of the page')} hint={slug ? `/blog/${slug}` : t('بيتكتب لوحده من العنوان الإنجليزي.', 'Taken from the English title.')}>{(p) => <input {...p} dir="ltr" value={v.slug} onChange={(e) => put({ slug: e.target.value })} placeholder={slugOf(v.titleEn)} />}</Field> : null}
        </div>
        <article dir={dir} lang={lang} aria-label={t('شكلها على الموقع', 'How it looks')} className="overflow-hidden rounded-xl bg-surface xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto" tabIndex={0}>
          {v.imageId ? <span aria-hidden className="block h-56 bg-cover bg-center" style={{ backgroundImage: `url(/api/site-image/${v.imageId}/960)` }} /> : <span aria-hidden className="block h-5" style={{ background: paint[v.topic] }} />}
          <div className="p-6 md:p-9"><h2 className="text-4xl font-extrabold leading-snug">{v[`title${k}`] || t('العنوان هيظهر هنا', 'The title appears here')}</h2><p className="mt-5 rounded-md bg-mango p-5 font-display text-xl font-bold text-on-line">{v[`answer${k}`] || t('والخلاصة هنا', 'And the summary here')}</p><Markdown text={v[`body${k}`]} /></div>
        </article>
      </div>
    </>
  );
}
