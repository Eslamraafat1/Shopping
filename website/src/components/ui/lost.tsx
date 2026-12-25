'use client';
import { useEffect } from 'react';
import { Logo } from '@/components/brand/logo';
import { useT } from '@/lib/t';
import { Button } from './kit';

/** You slept past your station: the line keeps going, your stop is behind you. */
export function Lost({ failed, inside = false }: { failed?: { error: Error; reset: () => void }; inside?: boolean }) {
  const { l, t } = useT(), Box = inside ? 'div' : 'main';
  useEffect(() => { if (failed) console.error(failed.error); }, [failed]);
  return (
    <Box className="tiles relative grid min-h-[calc(100dvh-72px)] grid-rows-[auto_1fr] overflow-hidden bg-bg px-5 py-6 md:px-12">
      {inside ? <span /> : <a href={`/${l}`} className="justify-self-start"><Logo locale={l} /></a>}
      <div className="grid content-center gap-10 py-10">
        <h1 className="max-w-5xl text-[clamp(2.75rem,9vw,7.5rem)] font-extrabold">{failed ? t('القطر وقف بين محطتين.', 'The train stopped between stations.') : t('نمت؟ محطتك عدّت.', 'Dozed off? You missed your stop.')}</h1>
        <svg viewBox="0 0 1200 150" className="w-[200%] max-w-none md:w-full rtl:-scale-x-100" fill="none" aria-hidden>
          <path d="M-20 60h520l60 50h700" stroke="var(--aubergine)" strokeWidth="18" strokeLinejoin="round" />
          {[120, 330].map((x) => <circle key={x} cx={x} cy="60" r="19" fill="var(--surface)" stroke="var(--ink)" strokeWidth="8" />)}
          <circle cx="330" cy="60" r="34" stroke="var(--bad)" strokeWidth="6" strokeDasharray="9 10" />
          {[700, 1000].map((x) => <circle key={x} cx={x} cy="110" r="19" fill="var(--surface)" stroke="var(--ink)" strokeWidth="8" />)}
          <circle cx={failed ? 530 : 860} cy={failed ? 85 : 110} r="15" fill="var(--mango)" stroke="var(--ink)" strokeWidth="5" className="animate-pulse motion-reduce:animate-none" />
        </svg>
        <div className="max-w-xl bg-bg">
          <p className="text-lg">{failed ? t('حصلت مشكلة عندنا، مش عندك. جرّب تاني، ولو فضلت كده ارجع لأول الخط.', 'Something went wrong on our side, not yours. Try again, or go back to the start of the line.') : t('الصفحة دي مش على الخط. ممكن العنوان اتكتب غلط أو المحطة اتنقلت.', 'This page is not on the line. The address may be mistyped, or the station has moved.')}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {failed ? <Button onClick={failed.reset}>{t('جرّب تاني', 'Try again')}</Button> : null}
            {([['', t('أول الخط', 'Start of the line')], ['/track', t('تتبّع طرد', 'Track a parcel')], ['/help', t('المساعدة', 'Help')]] as const).map(([p, text]) => <a key={p} href={`/${l}${p}`} className="inline-flex min-h-11 items-center font-display text-lg font-bold underline decoration-mango decoration-4 underline-offset-8">{text}</a>)}
          </div>
        </div>
      </div>
    </Box>
  );
}
