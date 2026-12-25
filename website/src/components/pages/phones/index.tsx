import type { CSSProperties } from 'react';
import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';

/** Real screens of the app, hung where the straps hang. They sway when the page brakes. */
export function Phones({ l }: { l: Locale }) {
  const t = tFor(l), list: [string, string, string][] = [['home', '#ffa91f', t('يومك: معاك إيه، ورايح فين', 'Your day: what you carry and where you are going')], ['map', '#1fa9d6', t('أسبوعك، ومحدش شايفه غيرك', 'Your week, seen by you alone')], ['carry', '#a4cf3f', t('الطرد خطوة خطوة', 'The parcel, step by step')], ['money', '#f0a4d3', t('فلوسك، والكاش اللي معاك لغيرك', 'Your money, and cash you hold for others')], ['c-home', '#1fa9d6', t('شحنات محلك كلها', 'All your shop’s shipments')], ['p-counter', '#ffa91f', t('كاونتر المحل الشريك', 'The partner shop’s counter')]];
  return (
    <div className="relative overflow-x-clip bg-[#efe6da] pb-14"><i aria-hidden className="absolute inset-x-0 top-8 z-10 h-5 border-y-[5px] border-[#2b0f25] bg-[#c9c3bd]" />
      <ul className="phones flex snap-x snap-mandatory gap-8 overflow-x-auto px-8 pb-4 pt-8 md:gap-12 md:px-16" tabIndex={0} aria-label={t('شاشات التطبيق', 'App screens')}>{list.map(([n, c, x], i) => <li key={n} className="phone w-[62vw] shrink-0 snap-center text-[#2b0f25] sm:w-64 xl:w-[17.5rem]" style={{ '--k': i } as CSSProperties}><span aria-hidden className="mx-auto block w-9 border-x-[5px] border-[#2b0f25]" style={{ background: c, height: `${[7, 11, 5, 9, 6, 10][i]}rem` }} />
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img src={`/images/app/${l}-${n}.webp`} alt={x} width={540} height={960} loading={i > 3 ? 'lazy' : undefined} className="w-full rounded-[1.6rem] border-[9px] border-[#2b0f25] bg-white" /><p className="mt-4 text-center font-display text-xl font-bold leading-snug">{x}</p></li>)}</ul>
    </div>
  );
}
