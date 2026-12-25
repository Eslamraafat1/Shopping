'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { defaultTrustPolicy, type TrustLevel } from '@/engines/trust';
import { money, num } from '@/lib/format';
import { useT } from '@/lib/t';

/** Starts from the policy shipped with the code and takes the one saved by the admin as soon as it is near. */
export function Limits() {
  const { l, t } = useT(), ref = useRef<HTMLOListElement>(null), [levels, set] = useState<readonly TrustLevel[]>(defaultTrustPolicy);
  useEffect(() => { const el = ref.current; if (!el) return; const see = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { see.disconnect(); api<{ items: TrustLevel[] }>('GET', '/trust-levels').then((r) => { if (r.items.length) set(r.items); }).catch(() => undefined); } }, { rootMargin: '600px' }); see.observe(el); return () => see.disconnect(); }, []);
  return (
    <ol ref={ref} data-levels className="relative grid gap-3 live:h-full">
      {levels.map((x, i) => (
        <li key={x.level} data-level className="border-s-[14px] border-ink bg-sky px-5 py-4 text-on-line live:absolute live:inset-x-0 live:bottom-0 live:border-0 live:bg-transparent live:p-0 live:text-ink" style={{ marginInlineStart: `calc(${i} * var(--rise, 0rem))` }}>
          <h3 className="flex items-baseline gap-3 font-display font-extrabold"><span className="text-2xl md:text-3xl live:md:text-4xl">{t('مستوى', 'Level')}</span><span className="text-4xl live:text-[clamp(5.4rem,17vw,16rem)] live:leading-[1.05]">{num(x.level, l)}</span></h3>
          <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2 live:mt-4 live:grid live:max-w-md live:gap-0">
            {([[t('أعلى قيمة للطرد', 'Highest parcel value'), money(x.maxParcelValue, l)], [t('طرود في نفس الوقت', 'Parcels at once'), num(x.maxParcels, l)], [t('كاش تحصيل معاك', 'Collected cash held'), x.maxCashHeld ? money(x.maxCashHeld, l) : t('لسه', 'Not yet')]] as const).map(([k, v]) => <div key={k} className="live:flex live:items-baseline live:justify-between live:gap-4 live:border-t-4 live:border-ink live:py-1.5 md:live:py-2"><dt className="text-sm font-medium md:text-base">{k}</dt><dd className="font-display text-xl font-bold tabular-nums md:text-2xl">{v}</dd></div>)}
          </dl>
        </li>
      ))}
    </ol>
  );
}
