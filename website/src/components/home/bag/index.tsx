import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Pic } from '@/components/ui/pic';
import shell from '@/images/cut-bag';
import inside from '@/images/cut-bag-xray';
import { Live } from '../live';
import { Seat, Station } from '../station';

/** 3. A backpack goes through the scanner, and one space inside it is empty. */
export function BagStation({ l }: { l: Locale }) {
  const t = tFor(l), things = [[t('لابتوب', 'Laptop'), 'bg-sky'], [t('علبة الأكل', 'Lunch box'), 'bg-mango'], [t('شمسية', 'Umbrella'), 'bg-pistachio'], [t('مكان فاضي', 'Empty space'), 'border-4 border-dashed border-ink']] as const;
  return (
    <Station id="bag" pin={2.4} className="bg-[#dfe8e8] text-ink dark:bg-[#221120]" live={<Live scene="bag" />}>
      <div className="stage grid gap-6 px-4 py-14 md:grid-cols-[1fr_minmax(0,1.1fr)] md:items-center md:px-10 live:py-0 max-md:live:content-start max-md:live:pt-6">
        <div className="relative z-10">
          <h2 id="bag-title" className="text-[clamp(2.4rem,5.4vw,5.6rem)] font-extrabold leading-[1.2]">{t('شنطتك فيها مكان.', 'There is room in your bag.')}</h2>
          <p className="mt-4 max-w-lg text-lg text-ink-muted md:text-xl">{t('أغلب الطرود اللي بنشحنها قد علبة جزمة أو أصغر، وأقل من ٣ كيلو. وإنت اللي بتحدد الحجم والوزن اللي تقبله.', 'Most parcels here are shoebox-sized or smaller and under 3 kg. You set the size and weight you accept.')}</p>
          <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-lg font-semibold max-md:live:hidden md:mt-9">{things.map(([n, c]) => <li key={n} className="flex items-center gap-3"><span aria-hidden className={`size-6 rounded-sm ${c}`} />{n}</li>)}</ul>
          <p data-hint className="mt-8 hidden items-center gap-3 font-display text-lg font-bold live:flex max-md:live:mt-3">{t('حرّك العدسة على الشنطة', 'Move the lens over the bag')}</p>
        </div>
        <div className="relative mx-auto w-full max-w-[44rem]">
          <div aria-hidden className="absolute inset-x-[-50vw] bottom-0 h-[13%] border-t-8 border-ink bg-[repeating-linear-gradient(90deg,#4b4152_0_3.5rem,#3a3040_3.5rem_3.9rem)]" data-belt />
          <div data-scan data-cursor="none" className="relative aspect-square touch-pan-y select-none live:cursor-none" role="img" aria-label={t('شنطة ضهر تحت جهاز الأشعة: لابتوب وعلبة أكل وشمسية، ومكان فاضي يساع طرد صغير', 'A backpack in a scanner: a laptop, a lunch box, an umbrella, and an empty space that fits a small parcel')}>
            <Pic img={shell} l={l} alt="" sizes="(min-width: 768px) 44rem, 100vw" className="absolute inset-0 size-full object-contain max-md:calm:hidden calm:start-[-20%] calm:w-1/2" />
            <div data-lens className="absolute inset-0 overflow-hidden bg-[#e9f3f3] calm:rounded-3xl live:[clip-path:circle(17%_at_50%_45%)]"><Pic img={inside} l={l} alt="" sizes="(min-width: 768px) 44rem, 100vw" className="size-full object-contain" />
              <span data-gap className="absolute start-auto left-[57.5%] top-[27%] h-[17%] w-[21%] rounded-lg border-4 border-dashed border-[#6a1b52]" />
              <span data-box className="absolute left-[57.5%] top-[27%] grid h-[17%] w-[21%] place-items-center rounded-lg bg-[#d9a04e] [box-shadow:inset_0_0_0_4px_#8a5a18] live:scale-0"><span className="absolute inset-y-0 w-[16%] bg-[#ffa91f]" /></span>
            </div>
            <span data-ring aria-hidden className="pointer-events-none absolute hidden aspect-square w-[34%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[10px] border-ink live:block" style={{ left: '50%', top: '45%' }}><i className="absolute -bottom-[42%] left-1/2 h-[42%] w-5 -translate-x-1/2 rounded-b-full bg-ink" /></span>
            <Seat className="absolute left-[64.5%] top-[31.5%] w-[7%]" />
          </div>
        </div>
      </div>
    </Station>
  );
}
