import { brand } from '@/config/brand';
import type { Locale } from '@/config/brand';
import { tFor } from '@/lib/pair';
import { Pic } from '@/components/ui/pic';
import { Go, Plain } from '@/components/site/go';
import day from '@/images/hero-day';
import dayTall from '@/images/hero-day-tall';
import dark from '@/images/hero-night';
import darkTall from '@/images/hero-night-tall';
import { Live } from '../live';
import { Station } from '../station';

/** 1. Hundreds of people already going somewhere; their lines turn out to be a network. */
export function CrowdStation({ l }: { l: Locale }) {
  const t = tFor(l), notes = [t('كل واحد من دول سايب وراه خط.', 'Every one of them leaves a line behind.'), t('اجمع الخطوط على بعض، تلاقي شبكة شحن كاملة ماشية لوحدها.', 'Put the lines together and a whole shipping network is already moving.'), t('إحنا بس بنسأل: في إيدك مكان لطرد صغير؟', 'We only ask: got a free hand for a small parcel?')];
  return (
    <Station id="crowd" pin={3.4} live={<Live scene="crowd" near="0%" />}>
      <div className="stage flex flex-col bg-bg md:block md:min-h-[calc(100svh-var(--head))]">
        <div className="relative min-h-[38svh] flex-1 overflow-hidden md:absolute md:inset-0 [[data-motion=on]_&]:absolute [[data-motion=on]_&]:inset-0">
          <div data-still className="absolute inset-0 origin-[50%_55%]">
            <div className="absolute inset-0 dark:hidden"><Pic img={day} tall={dayTall} l={l} priority when="light" sizes="100vw" className="size-full object-cover" /></div>
            <div className="absolute inset-0 hidden dark:block"><Pic img={dark} tall={darkTall} l={l} priority when="dark" alt="" sizes="100vw" className="size-full object-cover" /></div>
          </div>
          <div data-canvas aria-hidden className="absolute inset-0 opacity-0 transition-opacity duration-700 data-ready:opacity-100" />
        </div>
        <div data-sign className="relative z-10 bg-bg px-4 pt-5 pb-6 md:absolute md:bottom-0 md:start-0 md:w-[min(60rem,78%)] md:rounded-se-[2.5rem] md:px-10 md:pt-9 md:pb-10 [[data-motion=on]_&]:absolute [[data-motion=on]_&]:inset-x-0 [[data-motion=on]_&]:bottom-0 md:[[data-motion=on]_&]:end-auto">
          <h1 id="crowd-title" className="font-extrabold leading-[1.16] text-[clamp(2.7rem,min(8.4vw,13.5svh),7.4rem)]">{t('إنت رايح رايح.', "You're going anyway.")}<br />{t('خد دي بالمرّة.', 'Take this along.')}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-muted md:mt-5 md:text-xl">{t(`كل يوم آلاف الناس رايحة نفس الأماكن اللي طرود الشركات رايحة لها. ${brand.name.ar} بتوصّل الاتنين ببعض: المشوار موجود أصلًا، وإحنا بنضيف عليه طرد.`, `Every day thousands of people travel to the very places parcels need to go. ${brand.name.en} connects the two: the trip is already happening, we only add a parcel to it.`)}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-2 md:mt-7"><Go href="/sign-in?join=commuter" l={l} big>{t('ضيف مشوارك', 'Add your trip')}</Go><Plain href="/sign-in?join=company" l={l}>{t('ابعت أوردر', 'Send an order')}</Plain></div>
        </div>
        <div className="z-10 grid gap-2 bg-ink px-4 py-8 text-bg md:px-10 calm:md:mt-[calc(100svh-var(--head))] live:contents">
          {notes.map((n) => <p key={n} data-note className="font-display text-2xl font-bold md:text-4xl live:invisible live:absolute live:inset-x-0 live:bottom-0 live:bg-ink live:px-4 live:py-6 live:text-[clamp(1.6rem,3.6vw,3.2rem)] live:leading-snug live:text-bg md:live:end-auto md:live:max-w-[62rem] md:live:px-10 md:live:py-8">{n}</p>)}
        </div>
      </div>
    </Station>
  );
}
