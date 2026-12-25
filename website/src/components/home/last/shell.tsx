import type { ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Go } from '@/components/site/go';
import { Seat } from '../station';
import { Art, BOX, LAND } from './art';

/** The finished picture: the server sends this, and the live version only moves its parts. */
export function LastScene({ l, notes, tools }: { l: Locale; notes: ReactNode; tools?: ReactNode }) {
  const t = tFor(l);
  return (
    <div className="stage flex flex-col overflow-hidden bg-bg">
      <div className="relative z-10 px-4 pt-10 text-center md:pt-8"><h2 id="last-title" className="text-[clamp(2.6rem,min(5.4vw,11svh),7rem)] md:whitespace-nowrap font-extrabold leading-[1.15]">{t('وصلت. وهي كمان.', "You've arrived. So has the parcel.")}</h2></div>
      <div className="relative min-h-[22rem] flex-1 md:calm:min-h-[36rem]">
        <div className="absolute left-1/2 top-[56%] aspect-[12/7] w-[165%] -translate-x-1/2 -translate-y-1/2 md:top-1/2 md:w-[max(34rem,calc((100svh-25.5rem)*1.7))]"><Art className="size-full" /><Seat className="absolute w-[7%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${(LAND[0] / BOX[0]) * 100}%`, top: `${(LAND[1] / BOX[1]) * 100}%` }} /></div>
        {notes}
      </div>
      <div className="relative z-10 min-h-60 overflow-hidden bg-mango text-on-line md:min-h-48">
        <div className="grid justify-items-center gap-4 px-4 py-7 md:flex md:min-h-48 md:flex-wrap md:items-center md:justify-center md:gap-8"><Go href="/sign-in?join=commuter" l={l} big tone="ink">{t('ضيف مشوارك', 'Add your trip')}</Go><Go href="/sign-in?join=company" l={l} big className="bg-surface! text-ink!">{t('ابعت أوردر', 'Send an order')}</Go>{tools}</div>
        <div data-gate="a" aria-hidden className="absolute inset-y-0 left-0 hidden w-1/2 border-e-[10px] border-[#2b0f25] bg-[#6a1b52] rtl:border-e-0 rtl:border-s-[10px] live:block"><i className="absolute right-6 top-1/2 h-5 w-40 -translate-y-1/2 rounded-full bg-[#dfe5e6] md:w-72" /></div>
        <div data-gate="b" aria-hidden className="absolute inset-y-0 right-0 hidden w-1/2 bg-[#6a1b52] live:block"><i className="absolute left-6 top-1/2 h-5 w-40 -translate-y-1/2 rounded-full bg-[#dfe5e6] md:w-72" /></div>
      </div>
    </div>
  );
}
