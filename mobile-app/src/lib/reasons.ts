import type { Reason } from '@/api/types';
import type { Locale } from '@/config/brand';

const arabic = (n: number, [one, two, few]: [string, string, string]): string => (n === 2 ? two : `${new Intl.NumberFormat('ar-EG').format(n)} ${n <= 10 ? few : one}`);
/** Why a parcel fits, in the words the website uses (engines/matching.ts); a test compares the two. Long times are said in hours or days. */
export function describeReason(r: Reason, l: Locale): string {
  const all = 'minutes' in r ? r.minutes : 0, unit = all >= 2880 ? 2 : all >= 120 ? 1 : 0, n = Math.floor(all / [1, 60, 1440][unit]!);
  const ar = unit ? arabic(n, unit === 1 ? ['ساعة', 'ساعتين', 'ساعات'] : ['يوم', 'يومين', 'أيام']) : n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : `${new Intl.NumberFormat('ar-EG').format(n)} ${n <= 10 ? 'دقايق' : 'دقيقة'}`;
  const en = `${n} ${['minute', 'hour', 'day'][unit]}${n === 1 ? '' : 's'}`;
  const pick = (a: string, e: string): string => (l === 'ar' ? a : e);
  switch (r.code) {
    case 'pickup_on_route': return pick('الاستلام من محطة على سكتك', 'Pickup is at a stop on your route');
    case 'dropoff_on_route': return pick('التسليم في محطة على سكتك', 'Drop-off is at a stop on your route');
    case 'pickup_walk': return pick(`الاستلام على بعد ${ar} من محطتك`, `Pickup is ${en} from your stop`);
    case 'dropoff_walk': return pick(`التسليم على بعد ${ar} من محطتك`, `Drop-off is ${en} from your stop`);
    case 'arrives_early': return pick(`هتوصل قبل الميعاد بـ ${ar}`, `Arrives ${en} before the deadline`);
  }
}
