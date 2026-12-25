import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Live } from '../live';
import { Seat, Station } from '../station';

/** 4. The manifesto, painted along the tunnel wall and read through the train's windows. */
export function TunnelStation({ l }: { l: Locale }) {
  const t = tFor(l), wall = [
    t('المترو مليان ناس رايحة نفس المكان.', 'The metro is full of people going the same way.'), t('وفي نفس اللحظة، عربية شحن ماشية لوحدها.. لنفس المكان.', 'At the same moment, a van drives alone. To the same place.'),
    t('مشوارين على طريق واحد.', 'Two trips on one road.'), t('طب ما الطرد يركب معاهم؟', 'So why not let the parcel ride along?'),
    t('زحمة أقل، وفلوس تروح لحد ماشي أصلًا.', 'Less traffic, and the money goes to someone already on the way.'), t('إحنا ما اخترعناش طريق. إحنا لاحظناه.', "We didn't invent a road. We noticed one."),
  ];
  return (
    <Station id="tunnel" pin={5} className="bg-[#1a0b17] text-[#fbf1f7]" live={<Live scene="tunnel" />}>
      <div className="stage px-4 py-16 md:px-10 live:p-0">
        <h2 id="tunnel-title" className="font-display text-xl font-bold text-[#ffb945] md:text-2xl live:absolute live:inset-x-0 live:top-0 live:z-20 live:bg-[#e8ecea] live:px-4 live:py-3 live:text-[#2b0f25] md:live:px-10 md:live:py-5">{t('الفكرة كلها، مدهونة على حيطة النفق', 'The whole idea, painted on the tunnel wall')}</h2>
        <div data-wall className="mt-8 grid gap-6 live:absolute live:inset-y-0 live:start-0 live:mt-0 live:flex live:w-max live:items-center live:gap-0">
          {wall.map((line, i) => (
            <div key={line} data-frame className="live:relative live:flex live:h-full live:items-center live:ps-[24vw] live:pe-[30vw]">
              <span aria-hidden className="absolute inset-y-0 start-0 hidden w-10 bg-[repeating-linear-gradient(#2d1829_0_5rem,#241220_5rem_5.6rem)] live:block" /><span aria-hidden className="absolute start-[12vw] top-[22%] hidden h-5 w-40 rounded-full bg-[#ffcf7a] shadow-[0_0_90px_40px_#ffb94555] live:block" />
              <p className={`font-paint text-[clamp(1.9rem,4.4vw,3.6rem)] leading-[1.45] live:whitespace-nowrap live:text-[clamp(3.4rem,17svh,11rem)] ${i % 2 ? 'text-[#5cc8ec]' : 'text-[#fbf1f7]'}`}>{line}</p>
            </div>
          ))}
        </div>
        <div aria-hidden data-zoe className="absolute bottom-[17%] end-[8%] z-10 hidden aspect-[3/4] h-[30%] bg-[url(/images/zoe.webp)] bg-[length:1200%_100%] live:block md:h-[34%] ltr:-scale-x-100 rtl:scale-x-100" />
        {/* The inside of the carriage: two walls and the pillars between the windows. */}
        <div aria-hidden data-cabin className="absolute inset-0 z-10 hidden live:block">
          <div className="absolute inset-x-0 top-0 h-[13%] border-b-[14px] border-[#c3cbc8] bg-[#e8ecea]" /><div className="absolute inset-x-0 bottom-0 h-[17%] border-t-[14px] border-[#c3cbc8] bg-[#e8ecea]"><div className="mt-3 h-4 bg-[#6a1b52]" /></div>
          {['start-0 w-4 md:w-10', 'start-1/2 w-5 -ms-2.5 md:start-[32%] md:w-16', 'end-0 w-4 md:w-10', 'hidden md:block start-[66%] w-16'].map((c) => <div key={c} className={`absolute inset-y-[12%] bg-[#e8ecea] shadow-[inset_8px_0_0_#c3cbc8,inset_-8px_0_0_#c3cbc8] ${c}`} />)}
          <div className="absolute inset-x-0 top-[17%] h-3 bg-[#aab3b1]" />
          {[18, 47, 81].map((x, i) => <div key={x} data-strap className="absolute top-[17%] h-[17%] w-14 origin-top md:h-[20%] md:w-20" style={{ insetInlineStart: `${x}%` }}><i className="mx-auto block h-1/2 w-2.5 bg-[#efe7dc]" /><i className="mx-auto block h-1/2 w-full rounded-2xl border-[11px]" style={{ borderColor: ['#ffa91f', '#1fa9d6', '#a3cb4b'][i] }} /></div>)}
          <Seat className="absolute bottom-[calc(17%+14px)] start-[12%] w-10 md:w-14" />
        </div>
      </div>
    </Station>
  );
}
