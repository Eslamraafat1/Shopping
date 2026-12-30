import { here } from '@/server/site';
import { brand } from '@/config/brand';
import { setRequestLocale } from 'next-intl/server';
import { Go, Plain } from '@/components/site/go';
import { Crumbs, Direct, H2, NextStop, pad, Questions, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { Icon, type IconName } from '@/components/ui/icon';
import { Voices } from '@/components/pages/voices';
import { Pic } from '@/components/ui/pic';
import free from '@/images/free-hours';
import ride from '@/images/morning-ride';
import student from '@/images/student';
import { defaultPricing, priceShipment } from '@/engines/pricing';
import { clock, money, num, weekdays } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import { Doors, Redact, Road } from '@/components/scenes/mid';
import { Refuse } from '@/components/scenes/refuse';
import { Street } from '@/components/scenes/heroes';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/commuters', { title: t(`اكسب من مشوارك اليومي مع ${brand.name.ar}`, 'Earn from your daily trip'), description: t('بتركب مترو أو ميكروباص كل يوم؟ خد طرد صغير رايح نفس الاتجاه. من ١٨ سنة، من غير عربية، والرفض ببلاش.', 'On the metro or a microbus every day? Take a small parcel going your way. For people 18 and over, no vehicle needed, and declining is free.') }, { og: 'commuters' }); }
const pay = (km: number, size: 'S' | 'M' = 'S') => priceShipment(defaultPricing, { size, km, mode: 'route', pointCount: 1, cod: 0 }).commuterPayout;
/** day, minutes, km, size: an example week, priced by the real pricing engine. */
const week: { d: number; go: number; back: number; jobs: { at: number; km: number; size: 'S' | 'M' }[] }[] = [{ d: 0, go: 480, back: 960, jobs: [{ at: 480, km: 11, size: 'S' }] }, { d: 1, go: 480, back: 960, jobs: [{ at: 480, km: 9, size: 'S' }, { at: 960, km: 14, size: 'M' }] }, { d: 2, go: 540, back: 900, jobs: [] }, { d: 3, go: 480, back: 960, jobs: [{ at: 960, km: 12, size: 'S' }] }, { d: 4, go: 480, back: 840, jobs: [{ at: 480, km: 16, size: 'M' }, { at: 840, km: 9, size: 'S' }] }];

export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l), days = weekdays(l); setRequestLocale(l); let n = -1; const total = week.flatMap((w) => w.jobs).reduce((s, j) => s + pay(j.km, j.size), 0), count = week.flatMap((w) => w.jobs).length;
  const need: [IconName, string, string][] = [['shield', t('١٨ سنة أو أكتر', '18 or over'), t('ومعاك بطاقة سارية. بنتحقق منها مرة، وبتتخزن مشفّرة.', 'With a valid ID. We check it once and store it encrypted.')], ['phone', t('موبايل عليه نت', 'A phone with data'), t('التطبيق بيشتغل على أندرويد وآيفون، وبيستحمل لما الشبكة تقطع.', 'The app runs on Android and iPhone and copes when the signal drops.')], ['line', t('مشوار ثابت، أو ساعتين فاضيين', 'A regular trip, or two free hours'), t('مش محتاج عربية ولا موتوسيكل ولا خبرة.', 'No car, no motorbike, no experience needed.')]];
  return (
    <>
      <Sec className="flex flex-col justify-between overflow-hidden bg-[#ffc45e] text-[#2b0f25] lg:min-h-[calc(100svh-var(--head))]">
        <div className={`${pad} pb-6 pt-6`}><Crumbs l={l} trail={[{ name: t('اشتغل على سكتك', 'Carry on your way'), path: '/commuters' }]} />
          <h1 className="mt-4 text-[clamp(2.8rem,min(7.4vw,12svh),8.6rem)] font-extrabold leading-[1.12]">{t('نفس المشوار. بس بيدفعلك.', 'Same trip. Now it pays you.')}</h1><div className="mt-3 flex flex-wrap items-end justify-between gap-x-12 gap-y-6"><p className="max-w-3xl text-xl leading-relaxed md:text-2xl md:leading-relaxed">{t('إنت كده كده راكب. خد معاك طرد صغير من نقطة على سكتك وسيبه في نقطة تانية، وخد أجرته. الموضوع بيزوّد على مشوارك دقايق، وإنت اللي بتحدد كام.', 'You are riding anyway. Pick up a small parcel at a point on your way, leave it at another, and take the fee. It adds minutes to your trip, and you decide how many.')}</p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 max-sm:flex-col max-sm:items-start"><Go href="/sign-in?join=commuter" l={l} big tone="ink" className="bg-[#2b0f25]! text-white!">{t('ضيف مشوارك', 'Add your trip')}</Go><Plain href="/earnings" l={l} className="decoration-white">{t('احسبها الأول', 'Do the sums first')}</Plain></div></div></div>
        <Street l={l} pays={[pay(6), pay(12), pay(15, 'M'), pay(22)].map((x) => money(x, l))} />
      </Sec>
      <Sec><Pic img={ride} l={l} sizes="100vw" className="max-h-[80svh] w-full object-cover" /></Sec>
      <Direct l={l} path="/commuters" />
      <Sec pin={2.6} className="bg-surface" label={t('أسبوع على الخط', 'A week on the line')}>
        <Drive pin steps={8} />
        <div className={`stage ${pad} flex flex-col justify-center gap-6 py-14 live:py-3`}>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2"><h2 className="max-w-3xl text-[clamp(1.9rem,4.4vw,4.4rem)] font-extrabold leading-[1.2]">{t('جدولك زي ما هو. الفرق في الخانات.', 'Your timetable stays. The boxes fill up.')}</h2><p className="font-display text-xl font-bold">{t('مثال محسوب بأسعارنا', 'An example at our current prices')}</p></div>
          <div className="overflow-hidden border-[6px] border-ink text-on-line"><div className="grid grid-cols-[6.2rem_1fr_1fr] bg-ink font-display font-bold text-bg md:grid-cols-[11rem_1fr_1fr] md:text-2xl"><span className="p-2 md:p-3">{t('اليوم', 'Day')}</span><span className="p-2 md:p-3">{t('رايح', 'There')}</span><span className="p-2 md:p-3">{t('راجع', 'Back')}</span></div>
            {week.map((w) => <div key={w.d} className="grid grid-cols-[6.2rem_1fr_1fr] border-t-4 border-ink bg-[#f6f3ec] md:grid-cols-[11rem_1fr_1fr]"><span className="grid items-center p-2 font-display font-bold md:p-3 md:text-2xl">{days[w.d]}</span>{[w.go, w.back].map((m) => { const j = w.jobs.find((x) => x.at === m); if (j) n++; return <span key={m} className="relative grid min-h-14 items-center overflow-hidden border-s-4 border-ink px-2 md:min-h-[4.6rem] md:px-4"><span className="font-semibold tabular-nums">{clock(m, l)}</span>{j ? <span data-at={n} className="now-in absolute inset-1 flex items-center justify-between gap-2 bg-mango px-2 font-display text-lg font-extrabold md:px-4 md:text-3xl live:[clip-path:inset(0_0_100%_0)] live:data-past:[clip-path:inset(0)]"><span>{money(pay(j.km, j.size), l)}</span><span className="hidden text-base font-semibold sm:inline">{j.size === 'S' ? t('طرد صغير', 'Small parcel') : t('طرد متوسط', 'Medium parcel')}</span></span> : null}</span>; })}</div>)}
          </div>
          <p className="flex flex-wrap items-baseline gap-x-4 text-lg"><b data-at="7" className="now-in font-display text-4xl font-extrabold md:text-6xl live:opacity-0 live:data-past:opacity-100">{money(total, l)}</b><span className="max-w-2xl">{t(`${num(count, l)} طرود في أسبوع. تقدير مش وعد: فيه أسابيع أهدى وأسابيع أزحم، حسب الطلب على سكتك.`, `${count} parcels in a week. An estimate, not a promise: some weeks are quieter, some busier, depending on demand along your route.`)}</span></p>
        </div>
      </Sec>
      <Doors l={l} title={t('أربع طرق تشتغل بيها. وتقدر تخلطهم.', 'Four ways to work. Mix them if you like.')} items={[[t('على سكتي', 'On my way'), t('مشوارك الثابت بيتقارن بالطرود، وبيوصلك اللي يركب عليه بس.', 'Your regular trip is compared with parcels and only the ones that fit reach you.')], [t('عند الطلب', 'On demand'), t('فاضي؟ افتحها من ساعة لتمن ساعات، وهتوصلك طلبات قريبة من أقرب نقطة ليك. بنخزّن النقطة، مش مكانك.', 'Free? Switch it on for one to eight hours and get jobs near your closest point. We store the point, not your position.')], [t('متفرّغ', 'Full time'), t('شيفت بطرود متجمّعة في اتجاه واحد، وعدد أكبر في المرة.', 'A shift of parcels grouped in one direction, with more at a time.')], [t('ميكس', 'Mix'), t('قواعد بالأيام والساعات، والتطبيق بيبدّل بينها لوحده.', 'Rules by day and hour, and the app switches between them for you.')]]} />
      <Sec className="grid lg:grid-cols-[1fr_1.15fr]">
        <Pic img={student} l={l} sizes="(min-width: 1024px) 46vw, 100vw" className="size-full object-cover max-lg:aspect-[4/3]" />
        <div className="px-4 py-14 md:px-12 md:py-24"><H2>{t('محتاج إيه عشان تبدأ؟', 'What do you need to start?')}</H2><ul className="mt-10 grid gap-9">{need.map(([i, a, b]) => <li key={a} className="grid grid-cols-[auto_1fr] gap-5"><Icon name={i} className="size-12 text-aubergine" dot="var(--mango)" /><div><h3 className="font-display text-2xl font-bold md:text-3xl">{a}</h3><p className="mt-1 text-lg">{b}</p></div></li>)}</ul></div>
      </Sec>
      <Sec className="bg-pistachio py-16 text-on-line md:py-28">
        <div className={`${pad} grid gap-10 lg:grid-cols-[1.3fr_1fr]`}><div className="lg:order-last"><Refuse offers={[{ what: t('حلق في علبة', 'Earrings in a box'), way: t('من الدقي للتحرير، صغير', 'Dokki to Tahrir, small'), pay: money(pay(6), l) }, { what: t('جزمة', 'Shoes'), way: t('من مدينة نصر للجيزة، متوسط', 'Nasr City to Giza, medium'), pay: money(pay(18, 'M'), l) }, { what: t('كتابين', 'Two books'), way: t('من المعادي لوسط البلد، صغير', 'Maadi to Downtown, small'), pay: money(pay(12), l) }]} /></div><div className="grid content-center gap-6"><H2 className="text-[clamp(2.6rem,6.4vw,7rem)]">{t('«لأ» كلمة ببلاش هنا.', '“No” costs nothing here.')}</H2><div className="grid content-end gap-5 text-xl"><p>{t('قبل ما تقبل بتشوف نوع الحاجة، حجمها، وزنها، قيمتها المعلنة، والأجرة. مش مرتاح؟ ارفض من غير سبب، ومستواك ما بينزلش.', 'Before accepting you see what it is, its size, weight, declared value and the fee. Not comfortable? Decline without a reason and your level does not drop.')}</p><p>{t('ولو استلمت وحسيت إن فيه حاجة غلط: ما تفتحش، ما تشيلش، بلّغ. وتبليغك الصح بيتحسب لك مش عليك.', 'If something feels wrong at pickup: do not open it, do not carry it, report it. A fair report counts for you, never against you.')}</p><Plain href="/prohibited" l={l} className="justify-self-start decoration-white">{t('قايمة الممنوعات كاملة', 'The full prohibited list')}</Plain></div></div></div>
      </Sec>
      <Sec className={`${pad} grid gap-16 overflow-hidden py-16 md:py-28 lg:grid-cols-[1.1fr_1fr] lg:items-center`}><Drive />
        <div><H2>{t('مشوارك سرّك.', 'Your trip is yours alone.')}</H2><ul className="mt-8 grid gap-5 text-xl">{[t('ما بيظهرش لأي شركة ولا راكب ولا عميل.', 'No company, commuter or customer ever sees it.'), t('العميل بيشوف اسمك الأول، وصورتك لو وافقت بس.', 'Customers see your first name, and your photo only if you agree.'), t('المكالمات والرسايل من جوه التطبيق، ورقمك مايظهرش.', 'Calls and messages go through the app, so your number stays hidden.'), t('تختار النقط العامة بس، وتحدد ساعاتك، وتحظر أي حد.', 'Choose public points only, set your hours, block anyone.'), t('تقدر تشارك تسليم مباشر مع حد بتثق فيه.', 'Share a live hand-over with someone you trust.')].map((x) => <li key={x} className="border-s-[10px] border-mango ps-5">{x}</li>)}</ul><Plain href="/trust" l={l} className="mt-6">{t('كل تفاصيل الأمان', 'Everything about safety')}</Plain></div>
        <Redact l={l} rows={[{ k: t('الاسم الأول', 'First name'), v: t('منى', 'Mona') }, { k: t('اسم العيلة', 'Family name'), v: t('عبد الرحمن', 'Abdelrahman'), hide: true }, { k: t('الموبايل', 'Phone'), v: t('مخفي عن الكل', 'Hidden from all'), hide: true }, { k: t('المشوار اليومي', 'Daily trip'), v: t('من البيت للشغل', 'Home to work'), hide: true }, { k: t('مكان التسليم', 'Hand-over point'), v: t('محطة الدقي', 'Dokki station') }]} />
      </Sec>
      <Road l={l} title={t('من دلوقتي لأول طرد', 'From now to your first parcel')} items={[[t('سجّل', 'Sign up'), t('رقم موبايلك وكود. دقيقة.', 'Your phone and a code. A minute.')], [t('صوّر بطاقتك', 'Photograph your ID'), t('بيراجعها بني آدم مننا، وبيوصلك رد.', 'A person on our side reviews it and answers.')], [t('ارسم مشوارك', 'Draw your trip'), t('من فين لفين، وأي أيام، وإمتى.', 'Where from, where to, which days, what time.')], [t('اقبل أول طرد', 'Accept your first'), t('بيبدأ صغير: طرد واحد بقيمة لحد ٥٠٠ جنيه.', 'It starts small: one parcel worth up to EGP 500.')]]} />
      <Questions l={l} title={t('اللي بيتسأل على الرصيف', 'Asked on the platform')} items={[
        { q: t('لازم أشتغل عدد ساعات معين؟', 'Is there a minimum?'), a: t('لأ. لا ساعات ولا عدد. ممكن طرد في الشهر، وممكن كل يوم.', 'No. No hours, no quota. One parcel a month or one a day.') },
        { q: t('لو العميل ماجاش، فلوسي تضيع؟', 'If the customer does not show up, do I lose the fee?'), a: t('لأ. اللي بيشيل طرد بياخد أجرته، حتى لو رجع.', 'No. Whoever carried a parcel is paid for it, even when it goes back.') },
        { q: t('ينفع أشيل كاش؟', 'Will I hold cash?'), a: t('مش في الأول. مستوى ١ مفيش فيه تحصيل خالص. ومن مستوى ٢ بيبقى فيه حد أقصى للكاش اللي معاك، وتورّده في محل شريك.', 'Not at first. Level 1 has no cash at all. From level 2 there is a limit on what you hold, and you deposit it at a partner shop.') },
        { q: t('عليّا ضرايب أو تصاريح؟', 'What about tax and permits?'), a: t('الشروط القانونية للعمل ده بتتحدد في شروط المشاوير قبل الإطلاق. اقراها قبل ما توافق، واسأل لو حاجة مش واضحة.', 'The legal terms for this work are set out in the commuter terms before launch. Read them before you agree, and ask if anything is unclear.') }]} />
      <Voices />
      <Sec><Pic img={free} l={l} sizes="100vw" className="max-h-[80svh] w-full object-cover" /></Sec>
      <NextStop l={l} title={t('بكرة الصبح إنت راكب راكب.', 'Tomorrow morning you will be on board anyway.')} href="/sign-in?join=commuter" action={t('ضيف مشوارك', 'Add your trip')} next="/earnings" tone="aubergine" ride="bus" />
    </>
  );
}
