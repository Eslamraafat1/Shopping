import type { CSSProperties } from 'react';
import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Live } from '../live';
import { Seat, Station } from '../station';
import { folds, outline, signs } from './hand';

export const Hand = ({ i, className }: { i: number; className?: string }) => (
  <svg viewBox="-24 -12 248 300" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path data-hand d={outline(signs[i]!)} fill="#eff3f1" stroke="var(--on-line)" strokeWidth="9" />
    {folds(signs[i]!).map((f, k) => <path key={k} data-fold d={f.d} stroke="var(--on-line)" strokeWidth="7" opacity={f.o} />)}
  </svg>
);
/** 2. The signs people use to stop a microbus, each one bringing in someone who could carry. */
export function SignalStation({ l }: { l: Locale }) {
  const t = tFor(l);
  const who = [
    [t('طالب', 'A student'), t('محاضرة ٩ في الجيزة، كل يوم، من نفس الخط. الشنطة نصها فاضي.', 'A nine o’clock lecture in Giza, every day, on the same line. Half the bag is empty.')],
    [t('موظف', 'A clerk'), t('رايح الشغل وراجع منه. مشوارين في اليوم بيتعملوا كده كده.', 'To work and back. Two trips a day that happen no matter what.')],
    [t('بنت رايحة شغلها', 'On her way to work'), t('بتختار نقط مقابلة عامة بس، وفي مواعيدها هي، وتقدر ترفض أي طرد.', 'She picks public meeting points only, at her own hours, and can refuse any parcel.')],
    [t('ساعتين فاضيين', 'Two free hours'), t('مش طالع مشوار النهارده؟ افتح «عند الطلب» ساعتين، واقفلها وقت ما تحب.', 'No trip today? Switch on “on demand” for two hours, and off whenever you like.')],
  ] as const;
  // Width of each one-word answer in ems, so it always ends before the edge on a phone and before the hand on a wide screen.
  const wide = l === 'ar' ? [2.45, 3.1] : [4.6, 3.05];
  return (
    <Station id="signal" pin={4.6} className="bg-mango text-on-line" live={<Live scene="signal" />}>
      <div className="stage px-4 py-16 md:px-10 live:py-0">
        <h2 id="signal-title" className="max-w-3xl font-display text-2xl font-bold md:text-4xl live:absolute live:inset-x-4 live:top-6 live:z-10 md:live:inset-x-10 md:live:top-10">{t('إيد بتتمد، والميكروباص يقف. الإيد دي ممكن تكون إيد مين؟', 'A hand goes out and the microbus stops. Whose hand could it be?')}</h2>
        <ol className="mt-12 grid gap-12 md:grid-cols-2 live:mt-0 live:contents">
          {who.map(([word, line], i) => (
            <li key={word} data-who className="grid grid-cols-[8rem_1fr] items-center gap-x-5 border-t-4 border-on-line pt-6 live:invisible live:static live:block live:border-0 live:p-0">
              <div className="live:hidden"><Hand i={i} className="w-full" /></div>
              <div className="live:contents">
                <p className="overflow-hidden live:absolute live:inset-x-0 live:top-[13%] ltr:max-md:live:top-[19%] live:px-4 md:live:top-[17%] md:live:px-8"><span data-word style={i < 2 ? ({ '--wide': wide[i] } as CSSProperties) : undefined} className={`block font-display font-extrabold leading-[1.35] text-4xl ${i < 2 ? 'live:whitespace-nowrap live:text-[length:min(calc((100vw_-_2rem)/var(--wide)),29vw)] live:leading-[1.25] md:live:text-[length:min(calc((100vw_-_10rem)*0.66/var(--wide)),56svh)]' : 'live:text-[clamp(4rem,min(12vw,21svh),14rem)] live:leading-[1.2] md:live:max-w-[75%]'}`}>{word}</span></p>
                <p data-line className="mt-2 max-w-md text-lg live:absolute live:mt-0 live:font-semibold max-md:live:inset-x-0 max-md:live:bottom-0 max-md:live:z-10 max-md:live:min-h-28 max-md:live:max-w-none max-md:live:bg-on-line max-md:live:px-4 max-md:live:py-4 max-md:live:text-mango md:live:bottom-14 md:live:start-10 md:live:max-w-md md:live:text-2xl">{line}</p>
              </div>
            </li>
          ))}
        </ol>
        <div data-one className="absolute hidden live:block bottom-[-4%] end-[-10%] w-[min(92vw,56svh)] md:end-[2%] md:w-[min(60vw,60svh)] lg:w-[min(40vw,72svh)]"><Hand i={0} className="w-full ltr:-scale-x-100" /><Seat className="absolute start-[48%] top-[58%] w-9 md:w-14" /></div>
      </div>
    </Station>
  );
}
