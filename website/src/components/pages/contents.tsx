'use client';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/t';

/** The headings of the text beside it, read from the page itself so the two can never disagree. */
export function Contents({ of }: { of: string }) {
  const { t } = useT(), [list, set] = useState<{ id: string; text: string }[]>([]), [now, setNow] = useState(''), seen = useRef(false);
  useEffect(() => {
    const heads = [...document.querySelectorAll<HTMLElement>(`#${of} h2[id]`)]; if (!seen.current) { seen.current = true; requestAnimationFrame(() => set(heads.map((h) => ({ id: h.id, text: h.textContent ?? '' })))); }
    const io = new IntersectionObserver((es) => { const e = es.find((x) => x.isIntersecting); if (e) setNow(e.target.id); }, { rootMargin: '-15% 0px -70%' }); heads.forEach((h) => io.observe(h)); return () => io.disconnect();
  }, [of]);
  return <nav aria-label={t('عناوين الصفحة', 'On this page')} className="max-lg:hidden"><ol className="border-s-[8px] border-grout">{list.map((x) => <li key={x.id}><a href={`#${encodeURIComponent(x.id)}`} aria-current={now === x.id ? 'location' : undefined} className="relative -ms-[8px] flex min-h-11 items-center border-s-[8px] border-transparent py-1 ps-5 leading-snug hover:underline aria-[current]:border-mango aria-[current]:font-bold">{x.text}</a></li>)}</ol></nav>;
}
