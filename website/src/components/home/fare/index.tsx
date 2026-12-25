import type { Locale } from '@/config/brand';
import { homeQuestions } from '@/content/faq';
import { tFor } from '@/lib/pair';
import { Plain } from '@/components/site/go';
import { Pic } from '@/components/ui/pic';
import a from '@/images/cut-hand-a';
import b from '@/images/cut-hand-b';
import c from '@/images/cut-hand-c';
import d from '@/images/cut-hand-d';
import bus from '@/images/fare-bus';
import { Live } from '../live';
import { Seat, Station } from '../station';

/** Hands from the back seat to the driver: where each reaches, how big, and which way it leans. */
const hands = [[a, 38, 70, 17, -6], [b, 55, 56, 12, 9], [c, 45, 47, 9, -8], [d, 40, 40, 6.5, 6]] as const;
/** 14. Questions travel to the front like the fare, and the answer comes back like the change. */
export function FareStation({ l }: { l: Locale }) {
  const t = tFor(l);
  return (
    <Station id="fare" className="bg-[#e9dff0] text-ink dark:bg-[#24101f]" live={<Live scene="fare" />}>
      <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(26rem,1fr)]">
        <div className="relative overflow-hidden lg:sticky lg:top-[var(--head)] lg:h-[calc(100svh-var(--head))]">
          <Pic img={bus} l={l} sizes="(min-width: 1024px) 60vw, 100vw" className="aspect-[5/3] w-full object-cover lg:aspect-auto lg:h-full" />
          <div data-aisle aria-hidden className="absolute inset-0">{hands.map(([img, x, y, w, r], i) => <span key={img.name} data-hand className="absolute origin-bottom opacity-0" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, rotate: `${r}deg` }}><Pic img={img} l={l} alt="" sizes="20vw" className="w-full" /><i data-palm={i} className="absolute left-1/2 top-[14%]" /></span>)}
            <span data-note className="absolute left-0 top-0 grid h-12 w-20 place-items-center rounded-sm border-[5px] border-[#2b0f25] bg-[#ffa91f] opacity-0"><b className="font-paint text-2xl leading-none text-[#2b0f25]">{t('؟', '?')}</b></span></div>
          <Seat className="absolute left-[50%] top-[33%] w-6 md:w-9" />
        </div>
        <div className="px-4 py-12 md:px-10 lg:py-16">
          <h2 id="fare-title" className="text-[clamp(2.3rem,4.6vw,4.4rem)] font-extrabold leading-[1.2]">{t('عندك سؤال؟ عدّيه لقدام.', 'Got a question? Pass it forward.')}</h2>
          <div className="mt-8 border-t-[5px] border-ink">
            {homeQuestions(l).map((x) => <details key={x.id} name="fare" className="group border-b-[5px] border-ink"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-3 font-display text-xl font-bold leading-snug md:text-2xl [&::-webkit-details-marker]:hidden">{x.q}<span aria-hidden className="relative h-7 w-14 shrink-0 rounded-full border-[5px] border-current"><i className="absolute inset-y-0.5 start-0.5 aspect-square rounded-full bg-current transition-[inset-inline-start] duration-300 group-open:start-[calc(100%-1rem)] group-data-busy:start-[calc(50%-.4rem)]" /></span></summary><p data-answer className="pb-6 text-lg leading-loose">{x.a}</p></details>)}
          </div>
          <div className="mt-6"><Plain href="/help" l={l}>{t('باقي الأسئلة في صفحة المساعدة', 'More answers in help')}</Plain></div>
        </div>
      </div>
    </Station>
  );
}
