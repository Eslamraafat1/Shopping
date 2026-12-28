'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { brand } from '@/config/brand';
import { Icon } from '@/components/ui/icon';
import { LanguageLink } from '@/components/ui/switches';
import { usePathname } from '@/i18n/navigation';
import { useT } from '@/lib/t';
import { TrainSwitch } from './train-switch';
import { To } from './go';

const Menu = dynamic(() => import('./menu')), Palette = dynamic(() => import('./palette'));
const main = [['/commuters', 'ماشي بالمرّة', 'Commuters', 'bg-mango'], ['/brands', 'البراندات', 'Brands', 'bg-sky'], ['/shipping-companies', 'شركات الشحن', 'Shipping companies', 'bg-pistachio'], ['/pricing', 'الأسعار', 'Pricing', 'bg-aubergine']] as const;

export function Header() {
  const { l, t } = useT(), path = usePathname(), [menu, setMenu] = useState(false), [palette, setPalette] = useState(false);
  useEffect(() => { const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(true); } }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, []);
  return (
    <header className="sticky top-0 z-40 bg-bg">
      <div className="flex h-16 items-center gap-2 border-b-2 border-grout px-4 md:h-[4.5rem] md:gap-4 md:px-10">
        <To href="/" l={l} aria-label={`${brand.name[l]}${t('، الرئيسية', ', home')}`} className="me-auto rounded-md xl:me-8"><Logo locale={l} /></To>
        <nav aria-label={t('الرئيسية', 'Main')} className="me-auto hidden items-stretch gap-7 xl:flex">
          {main.map(([href, ar, en, c]) => <To key={href} href={href} l={l} aria-current={path === href ? 'page' : undefined} className="group relative flex h-[4.5rem] items-center font-display text-lg font-semibold">{t(ar, en)}<span aria-hidden className={`absolute inset-x-0 -bottom-0.5 h-1.5 origin-bottom transition-transform ${c} ${path === href ? '' : 'scale-y-[0.34] group-hover:scale-y-100'}`} /></To>)}
        </nav>
        <button type="button" onClick={() => setPalette(true)} aria-label={t('دوّر في الموقع', 'Search the site')} className="hidden size-11 place-items-center rounded-md hover:bg-grout/60 sm:grid"><Icon name="search" dot="var(--mango)" /></button>
        <TrainSwitch />
        <LanguageLink className="max-sm:px-2" />
        <To href="/sign-in" l={l} className="hidden min-h-11 items-center rounded-md px-3 font-semibold hover:bg-grout/60 md:inline-flex">{t('دخول', 'Sign in')}</To>
        <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-3 font-display font-semibold text-bg sm:px-4"><Icon name="map" dot="var(--mango)" /><span className="max-sm:sr-only">{t('الخريطة', 'Map')}</span></button>
      </div>
      {menu ? <Menu onClose={() => setMenu(false)} onSearch={() => { setMenu(false); setPalette(true); }} /> : null}
      {palette ? <Palette onClose={() => setPalette(false)} /> : null}
    </header>
  );
}
