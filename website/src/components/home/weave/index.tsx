import type { Locale } from '@/config/brand';
import { CITY, districts, thread, weave } from '@/engines/weave';
import { num } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { Late } from '../late';
import { Station } from '../station';
import { START, threadColours } from './look';

/** 13. Each commuter is a thread. Enough threads and the city is covered. */
export function WeaveStation({ l }: { l: Locale }) {
  const t = tFor(l), w = weave(START);
  return (
    <Station id="weave" className="bg-[#22101e] text-white">
      <div className="grid gap-x-14 gap-y-3 px-4 pt-14 md:px-10 md:pt-20 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <h2 id="weave-title" className="text-[clamp(2.4rem,6vw,6rem)] font-extrabold leading-[1.2]">{t('واحد يوصّل طرد. عشرة آلاف يغطّوا مدينة.', 'One person carries a parcel. Ten thousand cover a city.')}</h2>
        <p className="max-w-xl pb-2 text-lg text-[#e3d2df]">{t('محاكاة لمدينة تخيلية: كل واحد خيط بين شغله وبيته، وواحد من كل عشرة بيشيل طرد. الحي بينوّر لما يبقى فيه اتنين على الأقل يقدروا يوصّلوله النهارده من أغلب مناطق المحلات.', 'A simulation of an invented city: each person is a thread between work and home, and one in ten carries. A district lights up when at least two people can reach it today from most shopping areas.')}</p>
      </div>
      <Late tool="weave">
        <div className="relative mt-8 h-[38rem] md:h-[46rem]"><svg viewBox={`-.6 -.6 ${CITY.w + 1.2} ${CITY.h + 1.2}`} className="h-[calc(100%-13rem)] w-full" fill="none" role="img" aria-label={t(`${num(START, l)} راكب: ${num(w.covered, l)} حي من ${num(districts.length, l)} يوصلهم نفس اليوم`, `${START} commuters: ${w.covered} of ${districts.length} districts reachable the same day`)}>
          {Array.from({ length: 120 }, (_, i) => { const h = thread(i), a = districts[h.from]!, b = districts[h.to]!, o = ((i * 37) % 60) / 100 - 0.3; return <path key={i} d={`M${a.x + o} ${a.y + o}L${(h.bend[0] + o).toFixed(2)} ${(h.bend[1] + o).toFixed(2)}L${b.x + o} ${b.y + o}`} stroke={threadColours[i % 4]} strokeWidth=".045" strokeLinejoin="round" />; })}
          {districts.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r=".17" fill={w.sameDay[i] ? '#ffa91f' : '#22101e'} stroke="#fff" strokeWidth=".07" />)}
        </svg></div>
      </Late>
    </Station>
  );
}
