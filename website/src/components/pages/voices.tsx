'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useT } from '@/lib/t';

type Voice = { id: string; name: string; role: string; quoteAr: string | null; quoteEn: string | null };
const lines = ['var(--mango)', 'var(--sky)', 'var(--pistachio)'];
/** Real words from real people, added in admin with their permission. Until there are any, the page has no trace of this section. */
export function Voices() {
  const { l, t } = useT(), ref = useRef<HTMLDivElement>(null), [items, setItems] = useState<Voice[]>([]);
  useEffect(() => {
    // Asked for while still well below the screen, so nothing in view moves when it arrives.
    const near = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) return; near.disconnect(); api<{ items: Voice[] }>('GET', '/testimonials').then((r) => setItems(r.items.filter((v) => v.quoteAr ?? v.quoteEn).slice(0, 6))).catch(() => undefined); }, { rootMargin: '0px 0px 1600px 0px' });
    if (ref.current) near.observe(ref.current);
    return () => near.disconnect();
  }, []);
  return (
    <div ref={ref}>
      {items.length > 0 ? (
        <section className="px-4 py-16 md:px-10 md:py-28 xl:px-16">
          <h2 className="text-[clamp(2.1rem,4.8vw,4.8rem)] font-extrabold leading-[1.2]">{t('قالوها بنفسهم.', 'In their own words.')}</h2>
          <ul className={`mt-10 grid gap-x-12 gap-y-12 ${items.length > 1 ? 'md:grid-cols-2' : ''}`}>{items.map((v, i) => { const own = l === 'ar' ? v.quoteAr : v.quoteEn, lang = own ? l : l === 'ar' ? 'en' : 'ar'; return (
            <li key={v.id} className="relative ps-10">
              <span aria-hidden className="absolute inset-y-0 start-0 w-3 rounded-full" style={{ background: lines[i % lines.length] }} /><span aria-hidden className="absolute -start-1.5 bottom-1 size-6 rounded-full border-4 border-ink bg-surface" />
              <figure><blockquote lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className="font-display text-2xl font-semibold leading-relaxed md:text-3xl">{own ?? v.quoteAr ?? v.quoteEn}</blockquote><figcaption className="mt-4 text-lg"><b><bdi>{v.name}</bdi></b><span className="text-ink-muted">{t('، ', ', ')}<bdi>{v.role}</bdi></span></figcaption></figure>
            </li>); })}</ul>
        </section>) : null}
    </div>
  );
}
