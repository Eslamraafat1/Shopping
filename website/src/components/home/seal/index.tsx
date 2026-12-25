import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Pic } from '@/components/ui/pic';
import seal from '@/images/step-seal';
import { Live } from '../live';
import { Seat, Station } from '../station';

/** 12. The page itself is zipped shut. Scrolling pulls the slider down and shows what every handover leaves behind. */
export function SealStation({ l }: { l: Locale }) {
  const t = tFor(l);
  return (
    <Station id="seal" pin={3} className="bg-[#fff1d6] text-[#2b0f25]" live={<Live scene="seal" />}>
      <div className="stage grid content-center gap-8 px-4 py-14 md:px-10 live:py-4">
        <h2 id="seal-title" className="sr-only">{t('إيه اللي بيحمي كل تسليم', 'What protects every handover')}</h2>
        <div data-inside className="grid gap-x-16 gap-y-6 md:grid-cols-2 md:gap-x-[13rem]">
          <div data-row className="grid gap-5 md:gap-9">
            <Pic img={seal} l={l} sizes="(min-width: 768px) 38vw, 92vw" className="aspect-[2/1] w-full border-[8px] border-[#2b0f25] object-cover md:aspect-[8/5] max-md:live:aspect-[3/1]" />
            <div><h3 className="font-display text-3xl font-extrabold md:text-5xl">{t('صورة قبل القفل', 'A photo before closing')}</h3><p className="mt-1 text-base md:text-xl">{t('اللي جوه الطرد بيتصوّر، وبعدها يتقفل. لو حصل خلاف، الصورة موجودة.', 'The contents are photographed, then closed in. If anything is disputed, the photo is there.')}</p></div>
          </div>
          <div data-row className="grid content-between gap-5">
            <div className="border-b-[6px] border-[#2b0f25] pb-4"><p className="font-display text-[clamp(3.4rem,9.5vw,9.5rem)] font-extrabold leading-[1.1] tabular-nums" dir="ltr">{t('٠٤٨١٧٢', '048172')}</p><h3 className="font-display text-2xl font-bold md:text-3xl">{t('رقم الختم. بيتطابق في كل محطة.', 'The seal number, checked at every stop.')}</h3></div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:gap-y-7">{([[t('الكود', 'Code'), t('المستلم بس اللي معاه كود الاستلام.', 'Only the recipient has the collection code.')], [t('الساعة', 'Time'), t('كل حركة ليها وقتها، وما بتتعدّلش بعدها.', 'Each move is timed and cannot be edited later.')], [t('المكان', 'Place'), t('نقط عامة معروفة، مش عنوان بيت حد.', 'Known public points, never a home address.')], [t('مع مين', 'Who holds it'), t('شخص واحد معروف في كل لحظة.', 'One known person at every moment.')]] as const).map(([a, b]) => <div key={a}><dt className="font-display text-2xl font-extrabold md:text-3xl">{a}</dt><dd className="text-base md:text-lg">{b}</dd></div>)}</dl>
          </div>
        </div>
        <div data-cover aria-hidden className="absolute inset-0 hidden live:block">
          {(['a', 'b'] as const).map((k) => <div key={k} data-half={k} className="absolute inset-0 overflow-hidden bg-[#6a1b52] text-white">
            <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,#0000_0_14px,#ffffff0d_14px_16px)]" />
            <p className="absolute inset-x-0 top-[24%] text-center font-display text-[clamp(3.6rem,14vw,14rem)] font-extrabold leading-[1.2]">{t('مقفول.', 'Sealed.')}</p>
            <p className="absolute inset-x-6 top-[62%] text-center text-xl font-semibold md:text-3xl">{t('شد السوستة وشوف إيه اللي حاميه', 'Pull the zip to see what protects it')}</p>
          </div>)}
          <svg data-teeth className="absolute inset-0 size-full" fill="none"><path data-edge stroke="#2b0f25" strokeWidth="34" /><path data-edge stroke="#ffa91f" strokeWidth="20" strokeDasharray="9 9" /></svg>
          <div data-pull className="absolute left-1/2 top-0 -ms-9 w-[4.5rem]"><svg viewBox="0 0 72 170" className="w-full"><path d="M14 6h44l8 34-14 26H20L6 40Z" fill="#c9d1d2" stroke="#2b0f25" strokeWidth="6" /><path d="M36 50v34" stroke="#2b0f25" strokeWidth="10" /><rect x="19" y="78" width="34" height="84" rx="15" fill="#dfe5e6" stroke="#2b0f25" strokeWidth="6" /></svg><Seat className="absolute bottom-3 left-1/2 -ms-4 w-8" /></div>
        </div>
      </div>
    </Station>
  );
}
