'use client';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { World } from '@/components/worlds/world';
import { leave } from '@/lib/leave';
import { useT } from '@/lib/t';
import { Button } from './kit';

/** You slept past your station. The train keeps going, and stations keep passing, until somebody pulls the brake. */
export function Lost({ failed, inside = false }: { failed?: { error: Error; reset: () => void }; inside?: boolean }) {
  const { l, t } = useT(), Box = inside ? 'div' : 'main', [brake, pull] = useState(false);
  useEffect(() => { if (failed) console.error(failed.error); }, [failed]);
  const home = () => { leave(`/${l}`); };
  const stop = () => { if (brake) return; pull(true); if (!document.querySelector('.world-live[data-ready]')) home(); else setTimeout(home, 9000); };
  return (
    <Box className="relative isolate grid min-h-[calc(100dvh-72px)] grid-rows-[auto_1fr_auto] overflow-hidden bg-[#1c0a18] px-5 py-6 text-white md:px-12 md:py-10">
      {failed ? null : <World scene="tunnel" now className="[&]:absolute [&]:inset-0 -z-10" data={{ rtl: l === 'ar', words: [t('محطتك', 'Your stop'), t('أول الخط', 'Start of the line')], brake, onStop: home }}><Track /></World>}
      {inside ? <span /> : <a href={`/${l}`} className="justify-self-start rounded-md bg-white px-3 py-2 text-[#2b0f25]"><Logo locale={l} /></a>}
      <h1 className="mt-4 max-w-5xl self-start text-[clamp(2.75rem,8.4vw,8rem)] font-extrabold leading-[1.16] [text-shadow:0_0_2rem_#1c0a18]">{failed ? t('القطر وقف بين محطتين.', 'The train stopped between stations.') : t('نمت؟ محطتك عدّت.', 'Dozed off? You missed your stop.')}</h1>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div className="max-w-xl border-[6px] border-[#2b0f25] bg-white px-6 py-5 text-[#2b0f25]">
          <p className="text-lg">{failed ? t('حصلت مشكلة عندنا، مش عندك. جرّب تاني، ولو فضلت كده ارجع لأول الخط.', 'Something went wrong on our side, not yours. Try again, or go back to the start of the line.') : t('الصفحة دي مش على الخط. ممكن العنوان اتكتب غلط أو المحطة اتنقلت.', 'This page is not on the line. The address may be mistyped, or the station has moved.')}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
            {failed ? <Button onClick={failed.reset}>{t('جرّب تاني', 'Try again')}</Button> : null}
            {([['', t('أول الخط', 'Start of the line')], ['/track', t('تتبّع طرد', 'Track a parcel')], ['/help', t('المساعدة', 'Help')]] as const).map(([p, text]) => <a key={p} href={`/${l}${p}`} className="inline-flex min-h-11 items-center font-display text-lg font-bold underline decoration-mango decoration-4 underline-offset-8">{text}</a>)}
          </div>
        </div>
        {failed ? null : <button type="button" onClick={stop} aria-pressed={brake} className="brake group flex items-center gap-5 rounded-2xl border-[6px] border-white bg-[#c3281c] p-3 pe-7 text-start font-display text-white"><span aria-hidden className="relative block h-24 w-20 overflow-hidden rounded-lg bg-[#2b0f25]"><i className="brake-arm absolute start-1/2 top-0 h-16 w-3 rounded-b bg-white rtl:translate-x-1/2 ltr:-translate-x-1/2" /><i className="brake-arm absolute start-1/2 top-14 h-5 w-16 rounded-full border-[5px] border-white bg-mango rtl:translate-x-1/2 ltr:-translate-x-1/2" /></span><span className="grid"><b className="text-2xl font-extrabold leading-snug md:text-3xl md:leading-snug">{brake ? t('ماسك نفسك؟ بنقف', 'Hold on, stopping') : t('شد فرملة الطوارئ', 'Pull the emergency brake')}</b><span className="font-sans font-semibold">{t('القطر هيقف عند أول الخط', 'The train stops at the start of the line')}</span></span></button>}
      </div>
    </Box>
  );
}
const Track = () => <svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" className="size-full" fill="none" aria-hidden>{[560, 400, 270, 170, 100, 50].map((r, i) => <circle key={r} cx="600" cy="330" r={r} fill={i % 2 ? '#1c0a18' : '#2f1329'} stroke="#4a2741" strokeWidth={14 - i * 2} />)}<path d="M600 350L330 760M600 350L870 760" stroke="#c3a9bc" strokeWidth="9" />{[460, 540, 640].map((y, i) => <path key={y} d={`M${600 - 95 - i * 70} ${y}H${600 + 95 + i * 70}`} stroke="#6b4a62" strokeWidth={10 + i * 5} />)}</svg>;
