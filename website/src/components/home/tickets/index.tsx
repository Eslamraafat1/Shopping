import type { ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { clock, num, weekdays } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { Live } from '../live';
import { Seat, Station } from '../station';

function Ticket({ i, bg, title, children, line, l }: { i: number; bg: string; title: string; line: string; children: ReactNode; l: Locale }) {
  return (
    <li data-ticket className={`ticket ${bg} live:invisible`} style={{ '--i': i } as React.CSSProperties}>
      <div className="grid h-full gap-5 p-7 ps-9 md:grid-cols-[1.1fr_1fr] md:gap-10 md:p-12 md:ps-16">
        <div className="flex flex-col"><h3 className={`font-display font-extrabold leading-[1.15] ${l === 'ar' ? 'text-[clamp(3.2rem,10vw,9rem)]' : 'text-[clamp(2.8rem,8vw,7.4rem)]'}`}>{title}</h3><p className="mt-3 max-w-md text-lg font-medium md:mt-auto md:text-2xl">{line}</p></div>
        <div className="self-center">{children}</div>
      </div>
    </li>
  );
}
/** 6. Four ways to work, as four tickets that lock into each other and are punched together. */
export function TicketsStation({ l }: { l: Locale }) {
  const t = tFor(l), days = weekdays(l), week = ['a', 'a', 'a', 'a', 'b', '-', 'c'], runs = [[600, 5], [750, 4], [930, 6], [1080, 3]] as const;
  return (
    <Station id="tickets" pin={5.6} className="bg-[#e6d9ea] dark:bg-[#33152c]" live={<Live scene="tickets" />}>
      <div className="stage px-4 py-16 md:px-10 live:py-0">
        <h2 id="tickets-title" className="max-w-4xl text-[clamp(2.2rem,5vw,4.6rem)] font-extrabold leading-[1.2] md:live:max-w-none md:live:text-[clamp(2.2rem,4.4vw,4.6rem)] live:absolute live:top-5 live:z-0 md:live:top-8">{t('أربع تذاكر. واقطع اللي يناسبك.', 'Four tickets. Take the one that suits you.')}</h2>
        <ul data-stack className="mt-10 grid gap-6 live:mt-0 live:block">
          <Ticket i={0} l={l} bg="bg-mango text-on-line" title={t('على سكتي', 'On my way')} line={t('مشوارك الثابت زي ما هو. بنوريك بس الطرود اللي تركب عليه.', 'Your regular trip stays as it is. You only see parcels that fit it.')}>
            <svg viewBox="0 0 440 240" fill="none" className="w-full rtl:-scale-x-100" aria-hidden><path d="M20 200h90l70-70h90l70-90h80" stroke="currentColor" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />{[[20, 200], [420, 40]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="17" fill="#fff" stroke="currentColor" strokeWidth="9" />)}<circle cx="180" cy="130" r="19" fill="#fff" stroke="currentColor" strokeWidth="8" /><circle cx="270" cy="130" r="19" fill="#fff" stroke="currentColor" strokeWidth="8" /></svg>
          </Ticket>
          <Ticket i={1} l={l} bg="bg-sky text-on-line" title={t('عند الطلب', 'On demand')} line={t('فاضي دلوقتي؟ شغّلها، تجيلك طلبات قريبة من أقرب نقطة ليك. وتقفل بنفس الزرار.', 'Free right now? Switch it on for jobs near your closest point. The same switch turns it off.')}>
            <div className="relative mx-auto grid aspect-square w-[min(15rem,60%)] place-items-center md:w-full md:max-w-72" aria-hidden>{[100, 72, 44].map((s) => <span key={s} className="absolute rounded-full border-[9px] border-current" style={{ width: `${s}%`, height: `${s}%`, opacity: 1.25 - s / 130 }} />)}<span className="absolute start-[14%] top-[22%] size-7 rounded-full border-4 border-current bg-white" /><span className="absolute bottom-[16%] end-[24%] size-7 rounded-full border-4 border-current bg-white" /><span data-switch className="relative h-14 w-28 rounded-full border-[7px] border-current bg-white"><i className="absolute inset-y-1 end-1 aspect-square rounded-full bg-current" /></span></div>
          </Ticket>
          <Ticket i={2} l={l} bg="bg-pistachio text-on-line" title={t('متفرّغ', 'Full time')} line={t('شيفت كامل بمسارات متجمّعة: طرود ورا بعض في نفس الاتجاه، مش رايح جاي.', 'A full shift with grouped routes: parcels one after another in one direction, not back and forth.')}>
            <ol className="grid border-t-[5px] border-current font-display text-xl font-bold md:text-3xl" aria-label={t('مثال على يوم', 'An example day')}>{runs.map(([m, n]) => <li key={m} className="flex items-center justify-between gap-4 border-b-[5px] border-current py-2 md:py-3.5"><span className="tabular-nums">{clock(m, l)}</span><span aria-hidden className="flex gap-1.5">{Array.from({ length: n }, (_, k) => <i key={k} className="size-3.5 rounded-full bg-current md:size-5" />)}</span><span className="sr-only">{t(`${num(n, l)} طرود`, `${n} parcels`)}</span></li>)}</ol>
          </Ticket>
          <Ticket i={3} l={l} bg="bg-aubergine text-on-aubergine" title={t('ميكس', 'Mix')} line={t('أيام الشغل على سكتك، والخميس عند الطلب، والسبت شيفت. قواعدك إنت، والتطبيق ينفذها.', 'Workdays on your way, Thursday on demand, a shift on Saturday. Your rules, and the app follows them.')}>
            <ol className="grid grid-cols-7 gap-1.5 md:gap-2.5">{week.map((m, d) => <li key={d} className="grid justify-items-center gap-2"><span aria-hidden className={`h-28 w-full rounded-sm md:h-56 ${m === 'a' ? 'bg-mango' : m === 'b' ? 'bg-sky' : m === 'c' ? 'bg-pistachio' : 'border-4 border-dashed border-current opacity-60'}`} /><span className="text-sm font-semibold md:text-base">{l === 'ar' ? days[d]!.replace('ال', '').slice(0, 3) : days[d]!.slice(0, 3)}</span></li>)}</ol>
          </Ticket>
        </ul>
        <div data-punch aria-hidden className="absolute z-30 hidden live:block"><i /><b /></div><Seat className="punched z-20" />
      </div>
    </Station>
  );
}
