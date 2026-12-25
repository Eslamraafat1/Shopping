import type { Reason } from '@/api/types';
import type { Locale } from '@/config/brand';

/** Why a parcel fits, in the words the website uses (engines/matching.ts); a test compares the two. */
export function describeReason(r: Reason, l: Locale): string {
  const n = 'minutes' in r ? r.minutes : 0;
  const ar = n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : `${new Intl.NumberFormat('ar-EG').format(n)} ${n <= 10 ? 'دقايق' : 'دقيقة'}`;
  const en = `${n} minute${n === 1 ? '' : 's'}`;
  const pick = (a: string, e: string): string => (l === 'ar' ? a : e);
  switch (r.code) {
    case 'pickup_on_route': return pick('الاستلام من محطة على سكتك', 'Pickup is at a stop on your route');
    case 'dropoff_on_route': return pick('التسليم في محطة على سكتك', 'Drop-off is at a stop on your route');
    case 'pickup_walk': return pick(`الاستلام على بعد ${ar} من محطتك`, `Pickup is ${en} from your stop`);
    case 'dropoff_walk': return pick(`التسليم على بعد ${ar} من محطتك`, `Drop-off is ${en} from your stop`);
    case 'arrives_early': return pick(`هتوصل قبل الميعاد بـ ${ar}`, `Arrives ${en} before the deadline`);
  }
}
