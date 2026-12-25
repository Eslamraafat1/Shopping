import type { Locale } from '@/config/brand';
import { trustReasons } from '@/engines/trust';
import { num } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { Live } from '../live';
import { Station } from '../station';
import { Limits } from './limits';

/** 10. Trust is an escalator: every kept promise lifts you one step, and some mistakes bring you down. */
export function EscalatorStation({ l }: { l: Locale }) {
  const t = tFor(l), n = (x: number) => num(x, l);
  return (
    <Station id="escalator" pin={4.6} className="bg-[#cfe9f2] text-ink dark:bg-[#0f2530]" live={<Live scene="escalator" />}>
      <div className="stage grid gap-8 px-4 py-14 [--rise:0rem] md:px-10 lg:grid-cols-2 lg:[--rise:1.6rem] live:block live:py-0">
        <div data-view aria-hidden className="absolute inset-0 hidden live:block" />
        <div className="relative z-10 live:absolute live:start-4 live:top-6 live:max-w-[34rem] max-md:live:bg-[#cfe9f2] max-md:live:px-3 max-md:live:py-1 max-md:dark:live:bg-[#0f2530] md:live:start-10 md:live:top-10">
          <h2 id="escalator-title" className="text-[clamp(2.1rem,4.6vw,4.4rem)] font-extrabold leading-[1.2]">{t('الثقة هنا سلّم. وبتطلعه بالشغل.', 'Trust is an escalator here. Work moves it.')}</h2>
          <p className="mt-3 text-lg md:text-xl live:max-md:hidden">{t('بتبدأ بطرد واحد صغير. كل ما توصّل في الميعاد، المسموح ليك بيزيد. النوع والصورة والمنطقة مالهمش أي دور.', 'You start with one small parcel. Each on-time delivery raises what you may carry. Gender, photo and neighbourhood play no part.')}</p>
        </div>
        <div className="relative z-10 live:absolute live:bottom-6 live:start-4 live:h-[17.5rem] live:w-[calc(100%-2rem)] max-md:live:-mx-4 max-md:live:-mb-6 max-md:live:box-content max-md:live:bg-[#cfe9f2] max-md:live:px-4 max-md:live:pb-4 max-md:dark:live:bg-[#0f2530] md:live:w-[min(27rem,calc(100%-2rem))] md:live:bottom-10 md:live:start-10 md:live:h-[27rem]"><Limits /></div>
        <p data-down className="relative z-10 max-w-md border-s-[14px] border-bad bg-surface p-5 text-lg live:invisible live:absolute live:end-4 live:top-[42%] md:live:end-10 max-md:live:w-[calc(100%-2rem)]"><b className="block font-display text-2xl">{t('والسلم بينزل كمان', 'It goes down too')}</b>{t(`قبلت وماحضرتش: ${n(-trustReasons.no_show_after_accept)} نقط أقل. ختم اتكسر بسببك: ${n(-trustReasons.seal_broken_at_fault)}. طرد ضاع بسببك: ${n(-trustReasons.parcel_lost_at_fault)}. والاعتذار قبل ما تستلم ببلاش، والتظلّم بيراجعه بني آدم.`, `Accepting and not showing up costs ${-trustReasons.no_show_after_accept} points. A seal broken through your fault costs ${-trustReasons.seal_broken_at_fault}. A parcel lost through your fault costs ${-trustReasons.parcel_lost_at_fault}. Declining before pickup is free, and a person reviews every appeal.`)}</p>
      </div>
    </Station>
  );
}
