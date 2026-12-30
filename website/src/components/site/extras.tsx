'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { Toasts } from '@/components/ui/kit';
import { brand } from '@/config/brand';
import { company } from '@/config/company-facts';
import { api } from '@/lib/api';
import { calm } from '@/lib/motion';
import { useT } from '@/lib/t';
import { useCookiesOpen } from './consent';

const Cookies = dynamic(() => import('./cookies'));
/** Everything that can wait until the page is already readable. */
export function Extras() {
  const { l, t } = useT(), [ready, setReady] = useState(false), [notice, setNotice] = useState<{ ar: string; en: string } | null>(null), cookies = useCookiesOpen(), [away, setAway] = useState(false);
  useEffect(() => {
    let end: (() => void) | undefined, dead = false;
    const later = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1200));
    const timer = setTimeout(() => later(() => { if (dead) return; setReady(true); api<{ ar: string; en: string } | null>('GET', '/notice').then(setNotice).catch(() => undefined); if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') void navigator.serviceWorker.register('/sw.js').catch(() => undefined); if (matchMedia('(hover: hover) and (pointer: fine)').matches) void import('./cursor').then((m) => { if (!dead) end = m.cursor(); }); }), 2500);
    // Smooth scrolling starts with the first turn of a mouse wheel, never before.
    let smooth: (() => void) | undefined; const wheel = () => { window.removeEventListener('wheel', wheel); if (!calm()) void import('./smooth').then((m) => { if (!dead) smooth = m.smooth(); }); };
    window.addEventListener('wheel', wheel, { passive: true });
    return () => { dead = true; clearTimeout(timer); window.removeEventListener('wheel', wheel); end?.(); smooth?.(); };
  }, []);
  // The chat button waits until the first screen has passed, so it never sits on the main actions.
  useEffect(() => {
    if (!company().whatsapp) return;
    const look = () => setAway(scrollY > innerHeight * 0.7);
    look(); addEventListener('scroll', look, { passive: true }); return () => removeEventListener('scroll', look);
  }, []);
  const wa = company().whatsapp?.replace(/\D/g, '');
  return (
    <>
      {ready && cookies ? <Cookies /> : null}
      {notice ? <p role="status" className="fixed inset-x-0 top-[4.5rem] z-30 bg-sky px-5 py-2 text-center font-semibold text-on-line">{notice[l]}</p> : null}
      {wa && away ? <a href={`https://wa.me/${wa}?text=${encodeURIComponent(t(`أهلًا، عايز أسأل عن ${brand.name.ar}`, `Hello, a question about ${brand.name.en}`))}`} rel="noopener" className="fixed bottom-20 end-4 z-30 grid size-14 place-items-center rounded-full border-4 border-ink bg-pistachio text-on-line lg:bottom-6 lg:end-28" aria-label={t('كلّمنا على واتساب', 'Chat on WhatsApp')}><Icon name="message" className="size-7" /></a> : null}
      <Toasts />
    </>
  );
}
