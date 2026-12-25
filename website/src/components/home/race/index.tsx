import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Live } from '../live';
import { Seat, Station } from '../station';
import { curve, H, W } from './curve';

/** 9. The same order on two lines. Scroll is the clock. */
export function RaceStation({ l }: { l: Locale }) {
  const t = tFor(l), d = curve();
  return (
    <Station id="race" pin={4.2} live={<Live scene="race" />}>
      <div data-sky className="stage flex flex-col bg-[#ffd978] text-[#2b0f25]">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-x-10 gap-y-3 px-4 pt-8 md:px-10">
          <h2 id="race-title" className="max-w-3xl text-[clamp(2rem,4.4vw,4.2rem)] font-extrabold leading-[1.2]">{t('طلبت الضهر. فرحتك تستنى كام يوم؟', 'Ordered at noon. How long does the joy last?')}</h2>
          <p className="rounded-sm border-[3px] border-current px-3 py-1 font-semibold">{t('توضيح للفكرة، مش أرقام مقاسة', 'An illustration, not measured data')}</p>
        </div>
        <div className="relative flex flex-1 flex-col justify-end">
          <p data-clock aria-hidden className="pointer-events-none px-4 font-display text-[clamp(6rem,27vw,27rem)] font-extrabold leading-none tabular-nums md:px-10 calm:text-[clamp(4rem,14vw,12rem)] calm:pt-6 calm:leading-[1.2] live:absolute live:inset-x-0 live:top-1/2 live:-translate-y-[62%] live:text-center max-md:live:-translate-y-[100%]" dir={l === 'ar' ? 'rtl' : 'ltr'}>{t('١٢:٠٠', '12:00')}</p>
          <div className="relative mx-4 md:mx-10">
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[24svh] w-full overflow-visible rtl:-scale-x-100 calm:h-56" fill="none" aria-hidden>
              <clipPath id="race-cut"><rect data-cut x="-20" y="-40" width={W + 40} height={H + 80} /></clipPath>
              <path d={d} stroke="currentColor" strokeWidth="5" strokeDasharray="2 12" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".55" />
              <path data-joy d={d} clipPath="url(#race-cut)" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <p className="absolute start-0 top-0 max-w-64 font-semibold leading-snug">{t('حماس العميل', "The customer's excitement")}</p>
            <span data-face aria-hidden className="absolute hidden size-14 -translate-x-1/2 -translate-y-1/2 live:block md:size-20" style={{ left: 0, top: '50%' }}><svg viewBox="0 0 80 80" fill="none"><circle cx="40" cy="40" r="35" fill="#fff" stroke="#2b0f25" strokeWidth="7" /><circle cx="29" cy="34" r="4.5" fill="#2b0f25" /><circle cx="51" cy="34" r="4.5" fill="#2b0f25" /><path data-mouth d="M25 47Q40 60 55 47" stroke="#2b0f25" strokeWidth="6" strokeLinecap="round" /></svg></span>
          </div>
          <div className="relative mt-4 grid gap-5 border-t-[6px] border-current bg-[#2b0f25] px-4 py-7 text-white md:px-10 md:py-9">
            {([['same', t('طرد راكب مع حد ماشي في سكته', 'A parcel riding with someone already going'), t('وصل نفس اليوم، الساعة ٥:٣٠', 'Arrived the same day, at 5:30'), '#ffa91f', '60%'], ['wait', t('طرد مستني دوره في مخزن', 'A parcel waiting its turn in a depot'), t('لسه في السكة بعد ٣ أيام', 'Still on its way three days later'), '#b9a3b4', '100%']] as const).map(([k, a, b, c, w]) => (
              <div key={k} data-run={k} className="relative">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6"><span className="font-display text-lg font-bold md:text-2xl">{a}</span><span data-end className="text-sm md:text-lg">{b}</span></div>
                <div className="relative mt-2 h-4 rounded-full bg-white/20"><i data-bar className="absolute inset-y-0 start-0 rounded-full" style={{ width: w, background: c }} />{k === 'same' ? <span data-seat className="absolute -top-3 -ms-5 size-10" style={{ insetInlineStart: w }}><Seat className="w-full border-4 border-[#2b0f25]" /></span> : <span data-slow className="absolute -top-1.5 -ms-3.5 size-7 rounded-full border-[5px] border-white bg-[#6b5165]" style={{ insetInlineStart: w }} />}</div>
              </div>
            ))}
            <p className="max-w-3xl text-sm md:text-base">{t('الميعاد الحقيقي بيتحسب لكل طرد من المشاوير الموجودة ساعتها، ومش بنوعد بيه غير لما يبقى فيه اتنين على الأقل يقدروا يوصّلوه.', 'The real time is worked out for each parcel from the trips available then, and we promise it only when at least two people could carry it.')}</p>
          </div>
        </div>
      </div>
    </Station>
  );
}
