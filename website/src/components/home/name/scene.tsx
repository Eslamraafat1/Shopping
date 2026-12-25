import type { Locale } from '@/config/brand';
import { inkOn } from '@/lib/color';
import { tFor } from '@/lib/pair';
import { Icon } from '@/components/ui/icon';
import { Pic } from '@/components/ui/pic';
import parcel from '@/images/cut-parcel';
import tape from '@/images/cut-tape';
import van from '@/images/cut-van';

export const paints = ['#C2307A', '#0E7C66', '#1D4ED8', '#D9480F', '#111827', '#F2B705'] as const;
export const swatchName = (hex: string, l: Locale): string => { const t = tFor(l), names: Record<string, string> = { '#C2307A': t('وردي', 'Pink'), '#0E7C66': t('أخضر', 'Green'), '#1D4ED8': t('أزرق', 'Blue'), '#D9480F': t('برتقالي', 'Orange'), '#111827': t('أسود', 'Black'), '#F2B705': t('أصفر', 'Yellow') }; return names[hex] ?? hex; };
const mask = (url: string): React.CSSProperties => ({ maskImage: `url(${url})`, WebkitMaskImage: `url(${url})`, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' });
const mid = (img: { name: string; widths: number[] }) => `/images/${img.name}-${img.widths[Math.min(1, img.widths.length - 1)]}.webp`;

/** Everything a customer meets, wearing the visitor's name. The server and the live tool draw the same scene. */
export function BrandScene({ l, name, colour }: { l: Locale; name: string; colour: string }) {
  const t = tFor(l), on = inkOn(colour), full = { background: colour, color: on } as const, first = [...name][0] ?? '؟';
  return (
    <div className="relative mt-10 overflow-hidden pb-10 md:mt-6 md:h-[46rem] md:pb-0" role="img" aria-label={t(`شريط الطرد وصفحة التتبع والرسالة والختم والتطبيق والعربية باسم ${name}`, `Parcel tape, tracking page, message, seal, app card and van carrying the name ${name}`)}>
      <div aria-hidden className="absolute inset-x-[-4%] top-6 flex h-16 -rotate-2 items-center gap-10 overflow-hidden whitespace-nowrap font-display text-3xl font-extrabold md:top-[17rem] md:h-24 md:text-5xl" style={{ background: on, color: colour }}>{Array.from({ length: 14 }, (_, i) => <span key={i} className="flex shrink-0 items-center gap-10">{name}<i className="size-5 rounded-full bg-mango md:size-7" /></span>)}</div>
      <div aria-hidden className="relative grid grid-cols-2 gap-4 pt-28 md:block md:pt-0">
        <div className="relative col-span-2 mx-auto aspect-[5/4] w-[88%] md:absolute md:bottom-[-1rem] md:start-[-1%] md:w-[42rem]">
          <Pic img={parcel} l={l} alt="" sizes="(min-width: 768px) 42rem, 88vw" className="absolute inset-0 size-full object-contain" />
          <span className="absolute inset-0" style={{ ...mask(mid(tape)), background: colour }}><Pic img={tape} l={l} alt="" sizes="(min-width: 768px) 42rem, 88vw" className="size-full object-contain opacity-55 mix-blend-multiply" /></span>
        </div>
        <div className="relative col-span-2 mx-auto w-[min(21rem,94%)] rounded-[2.6rem] border-[11px] border-[#2b0f25] bg-white text-[#2b0f25] md:absolute md:end-[33%] md:top-0 md:w-[19.5rem]">
          <div className="flex items-center justify-between rounded-t-[1.9rem] px-5 pb-5 pt-7" style={full}><b className="max-w-[11rem] truncate font-display text-2xl">{name}</b><Icon name="parcel" className="size-7" /></div>
          <div className="px-5 py-5"><p className="font-display text-2xl font-extrabold leading-tight">{t('طردك في السكة', 'Your parcel is on its way')}</p><p className="mt-1 text-sm text-[#6b5165]">{t('مع حد متحقّق منه، وجاي ناحيتك', 'With a verified person, heading to you')}</p>
            <svg viewBox="0 0 240 190" className="mt-3 w-full rtl:-scale-x-100" fill="none"><path d="M22 168V120l44-44h70l50-50" stroke="#e4dfe3" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" /><path d="M22 168V120l44-44h40" stroke={colour} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" /><circle cx="22" cy="168" r="12" fill="#fff" stroke="#2b0f25" strokeWidth="6" /><circle cx="186" cy="26" r="12" fill="#fff" stroke="#2b0f25" strokeWidth="6" /><circle cx="106" cy="76" r="15" fill="#ffa91f" stroke="#2b0f25" strokeWidth="6" /></svg>
          </div>
        </div>
        <div className="relative self-start rounded-3xl rounded-es-none bg-[#e2f7d5] p-4 text-[#23331a] md:absolute md:end-[3%] md:top-[3rem] md:w-[21rem] md:p-5"><b className="block truncate font-display text-lg">{name}</b><p className="text-sm md:text-base">{t('طلبك خرج. هنبعتلك أول ما يقرّب، ومعاه الكود اللي تستلم بيه.', 'Your order has left. We will message you when it is close, with your collection code.')}</p><span className="mt-1 block text-end text-xs opacity-80">{t('٤:١٢ م', '4:12 pm')}</span></div>
        <div className="relative grid aspect-square place-content-center justify-items-center rounded-full border-[9px] border-dashed p-3 text-center md:absolute md:end-[5%] md:top-[15.5rem] md:w-56" style={{ background: colour, color: on, borderColor: on }}><b className="max-w-[7.5rem] truncate font-display text-xl md:max-w-40 md:text-3xl">{name}</b><span className="text-sm font-semibold md:text-base">{t('ختم رقم', 'Seal no.')}</span><span className="font-display text-lg font-bold tabular-nums md:text-xl" dir="ltr">{t('٠٤٨١٧٢', '048172')}</span></div>
        <div className="relative col-span-2 mx-auto aspect-[2/1] w-[92%] md:absolute md:bottom-0 md:end-[1%] md:w-[33rem]">
          <span className="absolute inset-0" style={{ ...mask(mid(van)), background: colour }} /><Pic img={van} l={l} alt="" sizes="(min-width: 768px) 33rem, 92vw" className="absolute inset-0 size-full object-contain mix-blend-multiply" />
          <b className="absolute inset-x-[12%] top-[55%] truncate text-center font-display text-lg font-extrabold leading-none md:text-3xl" style={{ color: on }}>{name}</b>
        </div>
        <div className="relative col-span-2 mx-auto flex w-[94%] items-center gap-4 rounded-3xl bg-white p-4 text-[#2b0f25] md:absolute md:bottom-[1.5rem] md:end-[38%] md:w-[20rem]"><span className="grid size-14 shrink-0 place-items-center rounded-2xl font-display text-3xl font-extrabold" style={full}>{first}</span><span className="min-w-0"><b className="block truncate font-display text-xl">{name}</b><span className="text-sm">{t('ختم سليم. جاهز للتسليم', 'Seal intact. Ready to hand over')}</span></span></div>
      </div>
    </div>
  );
}
