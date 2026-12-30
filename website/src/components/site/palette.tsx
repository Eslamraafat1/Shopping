'use client';
import { wordsOf, say } from '@/lib/pair';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { Icon, type IconName } from '@/components/ui/icon';
import { allStops } from '@/config/nav';
import { articles } from '@/content/blog';
import { helpPages } from '@/content/help';
import { usePathname, useRouter } from '@/i18n/navigation';
import { calm, setMotion } from '@/lib/motion';
import { useT } from '@/lib/t';

const plain = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
/** What people type when they do not know our name for a page. */
const more: Record<string, string> = { '/pricing': 'سعر اسعار تكلفة بكام كام price cost fee', '/earnings': 'فلوس مرتب دخل كسب money pay income', '/commuters': 'شغل وظيفة مندوب job work courier', '/track': 'فين الطرد اوردر رقم where parcel order', '/contact': 'رقم تليفون واتساب شكوى phone complaint', '/help': 'سؤال مشكلة question problem', '/brands': 'شركة براند متجر store shop business', '/shipping-companies': 'شحن مناديب couriers carriers', '/points': 'محل استلام pickup shop', '/prohibited': 'ممنوع ينفع ابعت allowed send', '/claims': 'تعويض ضاع اتكسر lost broken refund', '/trust': 'امان نصب سرقة safe safety scam', '/developers': 'ربط برمجة webhook integration', '/delete-account': 'امسح حذف remove', '/app': 'تحميل اندرويد ايفون download android iphone', '/same-day': 'النهارده سريع مستعجل today fast express' };
/** Ctrl or Cmd + K: go to any page, follow a parcel code, or change how the site looks. */
export default function Palette({ onClose }: { onClose: () => void }) {
  const { l, t } = useT(), router = useRouter(), path = usePathname(), { resolvedTheme, setTheme } = useTheme(), ref = useRef<HTMLDialogElement>(null), id = useId(), [q, setQ] = useState(''), [at, setAt] = useState(0);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  const all = useMemo(() => {
    const leave = (to: string) => () => { location.href = to; };
    const acts: { icon: IconName; text: string; words: string; run: () => void }[] = [
      { icon: 'line', text: t('ضيف مشوارك', 'Add your trip'), words: 'trip مشوار', run: leave(`/${l}/sign-in?join=commuter`) },
      { icon: 'parcel', text: t('ابعت أوردر', 'Send an order'), words: 'ship order شحن', run: leave(`/${l}/sign-in?join=company`) },
      { icon: 'user', text: t('دخول', 'Sign in'), words: 'login حساب', run: leave(`/${l}/sign-in`) },
      { icon: resolvedTheme === 'dark' ? 'sun' : 'moon', text: resolvedTheme === 'dark' ? t('وضع النهار', 'Day mode') : t('الوضع الليلي', 'Night mode'), words: 'theme dark light', run: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark') },
      { icon: calm() ? 'play' : 'pause', text: calm() ? t('شغّل الحركة', 'Turn motion on') : t('وقّف الحركة', 'Turn motion off'), words: 'motion animation', run: () => setMotion(calm()) },
      { icon: 'globe', text: l === 'ar' ? 'English' : 'العربية', words: 'language لغة', run: leave(`/${l === 'ar' ? 'en' : 'ar'}${path === '/' ? '' : path}`) },
    ];
    return [...acts, ...allStops.map((s) => ({ icon: 'network' as IconName, text: say(l, s), words: `${s.ar} ${s.en} ${more[s.path] ?? ''}`, run: () => router.push(s.path) })), ...helpPages.map((h) => ({ icon: 'info' as IconName, text: wordsOf(l, h).title, words: h.words, run: () => router.push(`/help/${h.slug}`) })), ...articles.map((a) => ({ icon: 'order' as IconName, text: wordsOf(l, a).title, words: `${a.ar.title} ${a.en.title} ${a.en.description}`, run: () => router.push(`/blog/${a.slug}`) }))];
  }, [l, t, router, path, resolvedTheme, setTheme]);
  const code = q.trim().replace(/\s/g, ''), isCode = /^[2-9A-Za-z]{12}$/.test(code), n = plain(q.trim());
  const found = [...(isCode ? [{ icon: 'pin' as IconName, text: t(`تتبّع ${code}`, `Track ${code}`), words: '', run: () => router.push(`/track/${code}`) }] : []), ...all.filter((x) => !n || plain(`${x.text} ${x.words}`).includes(n))].slice(0, 9), pick = Math.min(at, found.length - 1);
  const choose = (i: number) => { const x = found[i]; if (!x) return; ref.current?.close(); x.run(); };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={t('دوّر في الموقع', 'Search the site')} className="mx-auto mt-[12vh] mb-auto w-[min(38rem,calc(100vw-2rem))] rounded-md border-2 border-ink bg-surface p-0 text-ink backdrop:bg-[#1a0b17]/75">
      <div className="flex items-center gap-3 border-b-2 border-grout px-4"><Icon name="search" className="size-6" dot="var(--mango)" />
        <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} role="combobox" aria-expanded aria-controls={id} aria-activedescendant={found.length ? `${id}-${pick}` : undefined} aria-label={t('اسم صفحة أو رقم طرد', 'A page, or a parcel code')} placeholder={t('اسم صفحة أو رقم طرد', 'A page, or a parcel code')} className="min-h-16 w-full bg-transparent text-xl outline-none placeholder:text-ink-muted"
          onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((pick + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % Math.max(1, found.length)); } else if (e.key === 'Enter') { e.preventDefault(); choose(pick); } }} /></div>
      <ul id={id} role="listbox" aria-label={t('النتايج', 'Results')} className="max-h-[55vh] overflow-y-auto p-2">
        {found.map((x, i) => <li key={`${x.icon}${x.text}`} id={`${id}-${i}`} role="option" aria-selected={i === pick} onMouseMove={() => setAt(i)} onClick={() => choose(i)} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-sm px-3 text-lg ${i === pick ? 'bg-mango text-on-line' : ''}`}><Icon name={x.icon} dot={i === pick ? 'currentColor' : 'var(--mango)'} />{x.text}</li>)}
        {found.length === 0 ? <li className="px-3 py-6 text-ink-muted">{t('مفيش محطة بالاسم ده.', 'No stop by that name.')}</li> : null}
      </ul>
    </dialog>
  );
}
