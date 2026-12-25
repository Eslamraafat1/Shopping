import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Pic } from '@/components/ui/pic';
import carry from '@/images/step-carry';
import handover from '@/images/step-handover';
import match from '@/images/step-match';
import order from '@/images/step-order';
import seal from '@/images/step-seal';
import settle from '@/images/step-settle';
import { Live } from '../live';
import { Seat, Station } from '../station';

/** 7. A train of six open carriages, each one a step. Scrolling pulls it past. */
export function CarriagesStation({ l }: { l: Locale }) {
  const t = tFor(l);
  const cars = [
    [t('الطلب', 'Order'), t('البراند يكتب من فين لفين، والحجم والقيمة. يشوف السعر والميعاد اللي نقدر نلتزم بيه قبل ما يأكد.', 'The brand enters where from, where to, size and value, and sees the price and a time we can keep before confirming.'), order, 'mango'],
    [t('المطابقة', 'Match'), t('المحرّك يدوّر على مشوار موجود فعلًا يعدّي على النقطتين في الوقت ده، ويقول ليه اختاره.', 'The engine looks for a trip that already passes both points at that time, and says why it chose it.'), match, 'sky'],
    [t('الختم', 'Seal'), t('صورة للمحتوى قبل القفل، وبعدها ختم برقم. أي فتح بيبان.', 'A photo of the contents before closing, then a numbered seal. Any opening shows.'), seal, 'aubergine'],
    [t('المشوار', 'Carry'), t('الطرد يركب مع حد متحقّق منه. وطول الطريق فيه شخص واحد معروف مسؤول عنه.', 'The parcel rides with a verified person. At every moment exactly one known person holds it.'), carry, 'mango'],
    [t('التسليم', 'Hand over'), t('نقطة عامة، وكود، ونظرة على الختم. الاتنين بيأكدوا.', 'A public point, a code, a look at the seal. Both sides confirm.'), handover, 'pistachio'],
    [t('الحساب', 'Settle'), t('فلوس التحصيل للبراند، والأجرة للي وصّل، وكل قرش له سطر.', 'Collected cash goes to the brand, the fee to whoever carried, and every piastre has a line.'), settle, 'sky'],
  ] as const;
  return (
    <Station id="carriages" pin={5.5} className="overflow-x-clip bg-[#cfe3ea] text-ink dark:bg-[#1d1026]" live={<Live scene="carriages" />}>
      <div className="stage py-14 live:py-0">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[16%] bg-[#8b7f8f] dark:bg-[#0f060d]" /><div aria-hidden className="absolute inset-x-0 bottom-[8.5%] hidden h-3 bg-[#d7d2d9] live:block" />
        <div data-train className="relative grid gap-12 px-4 md:grid-cols-2 md:px-10 lg:grid-cols-3 live:absolute live:inset-y-0 live:start-0 live:flex live:w-max live:items-end live:gap-0 live:px-0 live:pb-[max(4.5%,2rem)]">
          <div className="max-w-xl md:col-span-2 lg:col-span-3 live:w-[88vw] live:max-w-none live:self-center live:px-5 md:live:w-[44rem] md:live:px-12">
            <h2 id="carriages-title" className="text-[clamp(2.5rem,5.6vw,5.4rem)] font-extrabold leading-[1.18]">{t('الأوردر بيركب إزاي؟', 'How does an order get on board?')}</h2>
            <p className="mt-4 text-lg md:text-2xl">{t('ست عربيات ورا بعض. عدّي عليهم واحدة واحدة.', 'Six carriages, one behind the other. Walk through them.')}</p>
          </div>
          {cars.map(([name, text, img, c], i) => (
            <article key={name} data-car className="relative live:w-[86vw] live:shrink-0 live:pe-7 md:live:w-[min(47rem,76svh)] md:live:pe-12">
              <div aria-hidden data-link className="absolute bottom-[19%] end-0 hidden h-[34%] w-7 origin-left bg-[repeating-linear-gradient(90deg,#3a3440_0_5px,#5d5264_5px_10px)] live:block md:w-12 rtl:origin-right" />
              <div className="relative rounded-[2.2rem] bg-[#f6f3ec] p-3 pt-6 text-[#2b0f25] md:rounded-[3rem] md:p-5 md:pt-9">
                <div aria-hidden className="absolute inset-x-[18%] -top-3 h-4 rounded-t-md bg-[#8d949a]" />
                <div className="relative overflow-hidden rounded-3xl border-[7px] border-[#3a3440] md:rounded-[2rem]">
                  <Pic img={img} l={l} alt="" sizes="(min-width: 768px) 46rem, 86vw" className="aspect-[3/2] w-full object-cover max-md:live:aspect-auto max-md:live:h-[36svh]" />
                  <div aria-hidden className="absolute inset-x-0 top-0 h-3 bg-[#aab3b1]" />{[14, 50, 86].map((x, k) => <span key={x} data-sway className="absolute top-1 -ms-4 block w-8 origin-top md:w-11 md:-ms-5" style={{ insetInlineStart: `${x}%` }}><i className="mx-auto block h-6 w-2 bg-[#efe7dc] md:h-10" /><i className="block h-7 rounded-xl border-[7px] md:h-9 md:border-[9px]" style={{ borderColor: ['#ffa91f', '#1fa9d6', '#a3cb4b'][(k + i) % 3] }} /></span>)}
                </div>
                <div className={`mt-3 h-3 rounded-sm ${{ mango: 'bg-[#ffa91f]', sky: 'bg-[#1fa9d6]', aubergine: 'bg-[#6a1b52]', pistachio: 'bg-[#a3cb4b]' }[c]}`} aria-hidden />
                <div className="grid gap-1 px-2 py-4 md:min-h-32 md:live:grid-cols-[auto_1fr] md:items-baseline md:live:gap-7 md:px-4"><h3 className="font-display text-4xl font-extrabold md:text-5xl">{name}</h3><p className="text-base md:text-lg">{text}</p></div>
              </div>
              <div aria-hidden className="mx-auto flex w-4/5 justify-between">{[0, 1, 2, 3].map((k) => <i key={k} data-wheel className={`-mt-3 grid size-14 place-items-center rounded-full border-[9px] border-[#3a3440] bg-[#c3cbc8] md:size-[4.6rem] md:border-[12px] ${k === 1 || k === 2 ? 'max-md:hidden' : ''}`}><b className="h-1/2 w-2 rounded bg-[#3a3440]" /></i>)}</div>
              {i === 0 ? <Seat className="absolute -top-7 start-[46%] w-11 md:-top-9 md:w-16" /> : null}
            </article>
          ))}
          <div aria-hidden className="hidden live:block live:w-[6vw]" />
        </div>
      </div>
    </Station>
  );
}
