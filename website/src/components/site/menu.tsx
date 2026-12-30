'use client';
import { say } from '@/lib/pair';
import { useEffect, useRef } from 'react';
import { Logo } from '@/components/brand/logo';
import { Icon } from '@/components/ui/icon';
import { usePathname } from '@/i18n/navigation';
import { industryStops, navLines } from '@/config/nav';
import { useT } from '@/lib/t';
import { To } from './go';

/** The whole site as a transit map. Each side is a line, each page a stop, and all four meet at one interchange. */
export default function Menu({ onClose, onSearch }: { onClose: () => void; onSearch: () => void }) {
  const { l, t } = useT(), path = usePathname(), ref = useRef<HTMLDialogElement>(null), start = useRef(path);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, []);
  useEffect(() => { if (path !== start.current) onClose(); }, [path, onClose]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={t('خريطة الموقع', 'Site map')} className="menu m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-bg p-0 text-ink">
      <div className="flex min-h-full flex-col">
        <div className="flex h-16 items-center gap-2 px-4 md:h-[4.5rem] md:px-10">
          <Logo locale={l} className="me-auto" />
          <button type="button" onClick={onSearch} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold hover:bg-grout/60"><Icon name="search" dot="var(--mango)" />{t('دوّر', 'Search')}</button>
          <button type="button" onClick={() => ref.current?.close()} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-4 font-display font-semibold text-bg"><Icon name="close" dot="var(--mango)" />{t('اقفل', 'Close')}</button>
        </div>
        <nav aria-label={t('كل الصفحات', 'All pages')} className="grid flex-1 content-center gap-y-8 py-8">
          {navLines.map((line, i) => (
            <section key={line.colour} className="menu-line relative" style={{ '--c': `var(--${line.colour})`, '--i': i, '--shift': `${[0, 3, 6, 1.5][i]}rem` } as React.CSSProperties}>
              <div aria-hidden className="menu-track" />
              <div className="relative grid gap-x-8 gap-y-1 ps-12 pe-4 md:grid-cols-[13rem_1fr] md:ps-[calc(2.5rem+var(--shift))] md:pe-10">
                <h2 className="font-display text-2xl font-extrabold md:pt-1 md:text-3xl">{say(l, line)}</h2>
                <ul className="flex flex-col md:flex-row md:flex-wrap md:gap-x-10">
                  {line.stops.map((s) => <li key={s.path} className="menu-stop"><To href={s.path} l={l} aria-current={path === s.path ? 'page' : undefined} onClick={() => { if (path === s.path) ref.current?.close(); }} className="flex min-h-11 items-center text-lg font-medium hover:underline hover:decoration-mango hover:decoration-4 hover:underline-offset-8 md:pt-9 md:text-xl">{say(l, s)}</To></li>)}
                </ul>
              </div>
            </section>
          ))}
          <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 border-t-2 border-dashed border-grout px-4 pt-6 md:px-10">
            <span className="font-display text-lg font-bold">{t('حسب شغلك', 'By trade')}</span>
            {industryStops.map((s) => <To key={s.path} href={s.path} l={l} className="inline-flex min-h-11 items-center text-ink-muted hover:text-ink">{say(l, s)}</To>)}
          </div>
        </nav>
      </div>
    </dialog>
  );
}
