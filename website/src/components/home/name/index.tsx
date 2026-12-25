import type { Locale } from '@/config/brand';
import { inkOn } from '@/lib/color';
import { tFor } from '@/lib/pair';
import { Go } from '@/components/site/go';
import { Late } from '../late';
import { Seat, Station } from '../station';
import { BrandScene, paints } from './scene';

/** 8. The visitor's own brand on everything the customer sees. */
export function NameStation({ l }: { l: Locale }) {
  const t = tFor(l), colour = paints[0], name = t('اسم برانداك', 'Your brand');
  return (
    <Station id="name" label={t('شبكة شحن باسمك', 'A shipping network in your name')}>
      <Late tool="studio">
        <div className="overflow-hidden" style={{ background: colour, color: inkOn(colour) }}>
          <div className="px-4 pt-14 md:px-10 md:pt-20">
            <p className="font-display text-2xl font-bold md:text-4xl">{t('شبكة شحن باسم', 'A shipping network called')}</p>
            <p className="mt-1 border-b-8 border-current font-display text-[clamp(3rem,10.5vw,10rem)] font-extrabold leading-[1.35]">{name}</p>
            <div className="mt-6 flex min-h-13 flex-wrap items-center gap-4"><Go href="/sign-in?join=company" l={l} tone="ink">{t('ابدأ باسمك', 'Start with your name')}</Go></div>
          </div>
          <BrandScene l={l} name={name} colour={colour} />
        </div>
      </Late>
      <Seat className="absolute end-6 top-16 w-9 md:end-14 md:top-24 md:w-14" />
    </Station>
  );
}
