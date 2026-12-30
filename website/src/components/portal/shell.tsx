'use client';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Logo } from '@/components/brand/logo';
import { brand } from '@/config/brand';
import { Icon, type IconName } from '@/components/ui/icon';
import { LanguageLink, ThemeButton } from '@/components/ui/switches';
import { Link, usePathname } from '@/i18n/navigation';
import { num } from '@/lib/format';
import { leave } from '@/lib/leave';
import { useT } from '@/lib/t';
import { useApi } from '@/lib/use-api';
import { Hello } from './hello';
import { useLive } from './providers';

export type NavItem = { href: string; ar: string; en: string; icon: IconName; group?: { ar: string; en: string } };
type Line = 'mango' | 'sky' | 'pistachio' | 'aubergine';

/** Navigation is a line; every screen is a station; the dot stands where you are. */
export function PortalShell({ items, line, who, extra, children }: { items: NavItem[]; line: Line; who: { title: string; sub: string }; extra?: ReactNode; children: ReactNode }) {
  const { l, t } = useT(), path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false), [palette, setPalette] = useState(false);
  useLive();
  const mail = useApi<{ items: { readAt: string | null }[] }>(items.some((i) => i.icon === 'bell') ? '/me/notifications' : null), fresh = mail.data?.items.filter((n) => !n.readAt).length ?? 0;
  const root = items[0]!.href;
  const here = [...items].sort((a, b) => b.href.length - a.href.length).find((i) => (i.href === root ? path === root : path.startsWith(i.href))) ?? items[0]!;
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); } };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, []);
  const nav = (id: string) => (
    <nav aria-label={t('أقسام اللوحة', 'Portal sections')} className="relative">
      <span aria-hidden className="absolute inset-y-5 start-[1.05rem] w-2 rounded-full" style={{ background: `var(--${line})` }} />
      <ul className="grid">
        {items.map((i) => {
          const on = i === here;
          return (
            <li key={i.href}>
              {i.group ? <p className="ms-11 mt-4 mb-1 text-sm text-ink-muted">{i.group[l]}</p> : null}
              <Link ref={on ? (e) => { if (e && e.offsetTop > innerHeight - 160) e.scrollIntoView({ block: 'center' }); } : undefined} href={i.href} onClick={() => setOpen(false)} aria-current={on ? 'page' : undefined} className={`group relative flex min-h-11 items-center gap-3 rounded-md pe-3 hover:bg-grout/40 ${on ? 'bg-bg font-bold' : ''}`}>
                <span className="relative z-10 ms-2.5 grid size-5 shrink-0 place-items-center rounded-full border-[3px] border-ink bg-surface">{on ? <motion.span layoutId={`dot-${id}`} className="size-2.5 rounded-full bg-mango ring-2 ring-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}</span>
                <Icon name={i.icon} className={`size-5 transition-transform group-hover:-translate-y-0.5 ${on ? 'text-ink' : 'text-ink-muted'}`} dot={`var(--${line})`} /><span>{i[l]}</span>{i.icon === 'bell' && fresh > 0 ? <span className="ms-auto min-w-7 rounded-full bg-mango px-2 text-center text-sm font-bold text-on-line"><span className="sr-only">{t('جديد: ', 'New: ')}</span>{num(fresh, l)}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
  const signOut = async (): Promise<void> => { await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); leave(`/${l}`); };
  const foot = <div className="mt-auto flex flex-wrap items-center gap-1 border-t-2 border-grout pt-3"><ThemeButton /><LanguageLink /><button type="button" onClick={() => void signOut()} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold hover:bg-grout/60"><Icon name="out" />{t('خروج', 'Sign out')}</button></div>;
  return (
    <MotionConfig reducedMotion="user">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-bg">{t('روح للمحتوى', 'Skip to content')}</a>
      <div className="lg:grid lg:min-h-dvh lg:grid-cols-[17.5rem_minmax(0,1fr)]">
        <aside className="hidden border-e-2 border-grout bg-surface lg:block">
          <div className="sticky top-0 flex h-dvh flex-col gap-5 overflow-y-auto p-4 print:hidden">
            <a href={`/${l}`} aria-label={`${brand.name[l]}${t('، الموقع', ', website')}`}><Logo locale={l} /></a>
            <div className="rounded-md px-3 py-2 text-on-line" style={{ background: `var(--${line})`, ...(line === 'aubergine' ? { color: 'var(--on-aubergine)' } : {}) }}><p className="truncate font-display text-lg font-bold leading-snug">{who.title}</p><p className="text-sm">{who.sub}</p></div>
            {extra}{nav('side')}{foot}
          </div>
        </aside>
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-8 bg-surface px-4 py-2 lg:hidden print:hidden" style={{ borderColor: `var(--${line})` }}>
          <p className="truncate font-display text-lg font-bold">{here[l]}</p>
          <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 font-semibold hover:bg-grout/60"><Icon name="menu" />{t('المحطات', 'Menu')}{fresh > 0 ? <span className="min-w-7 rounded-full bg-mango px-2 text-sm font-bold text-on-line"><span className="sr-only">{t('إشعارات جديدة: ', 'New notices: ')}</span>{num(fresh, l)}</span> : null}</button>
        </header>
        <AnimatePresence>{open ? <Sheet key="sheet" onClose={() => setOpen(false)} label={t('المحطات', 'Menu')}><p className="font-display text-lg font-bold">{who.title}</p>{extra}{nav('sheet')}{foot}</Sheet> : null}</AnimatePresence>
        <main id="content" className="min-w-0 px-4 py-6 md:px-8 md:py-8 print:p-0">{here === items[0] && path === root && line !== 'aubergine' ? <Hello line={line} name={line === 'mango' ? who.sub : who.title} /> : null}{children}</main>
      </div>
      {palette ? <Palette items={items} onClose={() => setPalette(false)} go={(h) => router.push(`/${l}${h}`)} /> : null}
    </MotionConfig>
  );
}
function Sheet({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useT();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="m-0 ms-auto h-dvh max-h-none w-[min(20rem,88vw)] max-w-none bg-surface p-0 text-ink backdrop:bg-[#1a0b17]/70">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex min-h-full flex-col gap-4 p-4"><button type="button" onClick={onClose} aria-label={t('اقفل', 'Close')} className="ms-auto grid size-11 place-items-center rounded-md hover:bg-grout/60"><Icon name="close" /></button>{children}</motion.div>
    </dialog>
  );
}
export function Palette({ items, onClose, go }: { items: NavItem[]; onClose: () => void; go: (href: string) => void }) {
  const { l, t } = useT(), [q, setQ] = useState(''), [at, setAt] = useState(0), ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const found = items.filter((i) => `${i.ar} ${i.en}`.toLowerCase().includes(q.trim().toLowerCase()));
  const pick = (i: NavItem | undefined): void => { if (i) { onClose(); go(i.href); } };
  return (
    <dialog ref={ref} aria-label={t('روح لأي مكان', 'Go anywhere')} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] rounded-md border-2 border-ink bg-surface p-0 text-ink backdrop:bg-[#1a0b17]/70">
      <input autoFocus role="combobox" aria-expanded aria-controls="palette-list" aria-activedescendant={found[at] ? `p-${at}` : undefined} value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder={t('رايح فين؟', 'Where to?')} aria-label={t('رايح فين؟', 'Where to?')}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(found.length - 1, a + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(0, a - 1)); } if (e.key === 'Enter') pick(found[at]); }}
        className="w-full border-b-2 border-grout bg-surface px-5 py-4 text-xl focus:outline-none" />
      <ul id="palette-list" role="listbox" aria-label={t('النتايج', 'Results')} className="max-h-[50vh] overflow-y-auto p-2">
        {found.map((i, n) => <li key={i.href} id={`p-${n}`} role="option" aria-selected={n === at} onMouseEnter={() => setAt(n)} onClick={() => pick(i)} className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 ${n === at ? 'bg-ink text-bg' : ''}`}><Icon name={i.icon} dot="var(--mango)" />{i[l]}</li>)}
        {found.length === 0 ? <li className="px-3 py-6 text-center text-ink-muted">{t('مفيش محطة بالاسم ده.', 'No stop by that name.')}</li> : null}
      </ul>
    </dialog>
  );
}
export function PageHead({ title, children, lead }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return <header className="head-line relative mb-7 flex flex-wrap items-end justify-between gap-4 pb-6 print:hidden"><div><h1 className="text-3xl font-extrabold md:text-4xl">{title}</h1>{lead ? <p className="mt-1 max-w-2xl text-ink-muted">{lead}</p> : null}</div>{children ? <div className="flex flex-wrap gap-2">{children}</div> : null}</header>;
}
