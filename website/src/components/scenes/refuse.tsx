'use client';
import { useState } from 'react';
import { num } from '@/lib/format';
import { useT } from '@/lib/t';

const paints = ['#ffa91f', '#1fa9d6', '#fff8ea', '#f0a4d3'];
/** A pile of offers you can throw away. Nothing bad happens, which is the point. */
export function Refuse({ offers }: { offers: { what: string; way: string; pay: string }[] }) {
  const { l, t } = useT(), [n, set] = useState(0), left = offers.length - n;
  return (
    <div className="relative mx-auto w-full max-w-[34rem]">
      <div className="refuse relative h-[23rem] md:h-[27rem]">
        <div className="absolute inset-0 grid place-content-center gap-2 border-[8px] border-dashed border-[#2b0f25] p-6 text-center"><p className="font-display text-4xl font-extrabold leading-snug md:text-5xl md:leading-snug">{t('ومحصلش حاجة.', 'And nothing happened.')}</p><p className="text-xl">{t('مستواك زي ما هو، والعروض الجاية جاية.', 'Your level is the same and offers keep coming.')}</p></div>
        {offers.map((o, i) => <div key={o.what} className="refuse-card absolute inset-0 flex flex-col justify-between border-[8px] border-[#2b0f25] p-6 text-[#2b0f25] md:p-9" data-gone={i < n || undefined} inert={i !== n} aria-hidden={i !== n} style={{ background: paints[i % 4], zIndex: offers.length - i, '--r': `${[-2, 2.5, -4, 3][i % 4]! * Math.min(1, i - n + (i === n ? 0 : .3))}deg`, '--s': i % 2 ? 1 : -1 } as React.CSSProperties}><p className="flex justify-between text-lg font-bold"><span>{t('عرض', 'Offer')} {num(i + 1, l)}</span><span>{t('مثال', 'Example')}</span></p><div><p className="font-display text-4xl font-extrabold leading-snug md:text-5xl md:leading-snug">{o.what}</p><p className="mt-2 text-xl md:text-2xl">{o.way}</p></div><p className="font-display text-5xl font-extrabold md:text-7xl md:leading-snug">{o.pay}</p></div>)}
      </div>
      <div className="mt-6 flex min-h-16 items-center gap-4"><button type="button" onClick={() => set(left ? n + 1 : 0)} className="min-h-16 flex-1 rounded-full bg-[#2b0f25] px-8 font-display text-3xl font-extrabold text-white transition-transform active:scale-95">{left ? t('لأ', 'No') : t('رجّع العروض', 'Bring them back')}</button><p aria-live="polite" className="min-w-28 text-lg font-semibold">{left ? t(`فاضل ${num(left, l)}`, `${left} left`) : t('خلصوا', 'All gone')}</p></div>
    </div>
  );
}
