import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Late } from '../late';
import { Station } from '../station';

/** 5. The visitor's own trip on a real map, answered by the real matching engine. */
export function TripStation({ l }: { l: Locale }) {
  const t = tFor(l);
  return (
    <Station id="trip" className="bg-bg">
      <div className="border-t-[14px] border-mango px-4 pt-14 md:px-10 md:pt-20">
        <h2 id="trip-title" className="max-w-5xl text-[clamp(2.4rem,6.4vw,6.4rem)] font-extrabold leading-[1.18]">{t('نفس المشوار. بس بيدفعلك.', 'Same trip. Now it pays you.')}</h2>
        <p className="mt-4 max-w-2xl text-lg text-ink-muted md:text-xl">{t('قولّنا رايح منين لفين وإمتى. هنرسم سكتك، ونورّيك أمثلة طرود تركب عليها، وتقدير بالأرقام اللي اتحسب بيها.', 'Tell us where from, where to and when. We draw your route, show example parcels that fit it, and an estimate with the numbers behind it.')}</p>
      </div>
      <Late tool="trip">
        <div className="mt-10 grid min-h-[48rem] place-items-center bg-[#dfe6e6] px-4 text-center dark:bg-[#241220] lg:min-h-[44rem]"><p className="max-w-md font-semibold">{t('الخريطة بتفتح هنا. لو ما ظهرتش، تقدر تضيف مشوارك من صفحة الاشتراك.', 'The map opens here. If it does not, you can add your trip on the sign-up page.')} <a className="underline underline-offset-4" href={`/${l}/sign-in?join=commuter`}>{t('ضيف مشوارك', 'Add your trip')}</a></p></div>
      </Late>
    </Station>
  );
}
