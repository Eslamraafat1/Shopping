import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Go } from '@/components/site/go';
import { Late } from '../late';
import { Seat, Station } from '../station';
import { Track } from './track';

/** 11. A shipping company's line is full. One lever opens four more. */
export function JunctionStation({ l }: { l: Locale }) {
  const t = tFor(l);
  return (
    <Station id="junction" className="overflow-hidden bg-pistachio text-on-line">
      <div className="grid gap-x-14 gap-y-4 px-4 pt-14 md:px-10 md:pt-20 lg:grid-cols-[1.25fr_1fr] lg:items-end">
        <h2 id="junction-title" className="text-[clamp(2.7rem,7.4vw,7.6rem)] font-extrabold leading-[1.15]">{t('الموسم زحمة؟ إحنا الزحمة.', 'Rush season? We are the rush.')}</h2>
        <div className="max-w-xl pb-3 text-lg md:text-xl"><p>{t('لو عندك شركة شحن، حوّل علينا اللي فوق طاقتك. طرودك بتمشي مع ناسنا، وباسمك ولونك على كل ورقة وكل رسالة.', 'If you run a shipping company, switch your overflow to us. Your parcels travel with our people, with your name and colour on every label and message.')}</p><div className="mt-5"><Go href="/shipping-companies" l={l} tone="ink">{t('شوف التحويلة بتشتغل إزاي', 'See how overflow works')}</Go></div></div>
      </div>
      <div className="relative">
        <Late tool="junction"><div className="mt-8 px-2 pb-10 md:px-6"><Track l={l} thrown={false} /><div className="mt-2 min-h-44 px-2 text-lg font-semibold md:min-h-36">{t('خط الشركة لوحده: الطرود واقفة ورا بعض.', 'The company line on its own: parcels wait behind each other.')}</div></div></Late>
        <Seat className="absolute start-[50%] top-3 w-8 md:w-11" />
      </div>
    </Station>
  );
}
