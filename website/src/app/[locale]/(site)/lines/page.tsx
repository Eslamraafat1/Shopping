import { here } from '@/server/site';
import { brand } from '@/config/brand';
import { connection } from 'next/server';
import { setRequestLocale } from 'next-intl/server';
import { To } from '@/components/site/go';
import { Crumbs, H2, NextStop, pad, Questions, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { LeadForm } from '@/components/pages/lead-form';
import { Pic } from '@/components/ui/pic';
import micro from '@/images/line-microbus';
import { num } from '@/lib/format';
import { Flight } from '@/components/worlds/sections';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import { modeName, publicLines } from '@/server/network-read';
import { Calendar } from '@/components/scenes/mid';
import { Network } from '@/components/scenes/heroes';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/lines', { title: t(`خطوط ${brand.name.ar} في القاهرة الكبرى`, `${brand.name.en} lines in Greater Cairo`), description: t('الخطوط اللي بنبدأ بيها، محطاتها ووقت كل واحدة، ومين بيشيل عليها. ولو خطك مش هنا قولّنا.', 'The lines we start with, their stops and timing, and who carries on them. If yours is missing, tell us.') }, { og: 'lines' }); }
export const lineFill = { aubergine: 'bg-[#6a1b52] text-white', mango: 'bg-mango text-on-line', sky: 'bg-sky text-on-line', pistachio: 'bg-pistachio text-on-line' } as const;
export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l); setRequestLocale(l); await connection(); const all = await publicLines();
  return (
    <>
      <Sec className="flex flex-col justify-between overflow-hidden bg-[#efe6da] pt-6 text-[#2b0f25] lg:min-h-[calc(100svh-var(--head))]"><div className={pad}><Crumbs l={l} trail={[{ name: t('الخطوط', 'Lines'), path: '/lines' }]} /><div className="mt-5 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end"><h1 className="text-[clamp(2.7rem,min(7vw,12svh),8rem)] font-extrabold leading-[1.13]">{t('بنبدأ من السكك اللي الناس عليها أصلًا.', 'We start where people already ride.')}</h1><p className="text-xl leading-relaxed">{t(`${num(all.length, l)} خطوط في القاهرة الكبرى. كل واحد له طبعه: مترو بميعاد، أو ميكروباص بيقوم لما يتملي. ادخل الخط وشوف محطاته.`, `${all.length} lines in Greater Cairo, each with its own temper: a metro that keeps time, a microbus that leaves when full. Step in and see the stops.`)}</p></div></div><Network className="mt-8 h-[44svh] min-h-[15rem] w-full" /></Sec>
      <Flight l={l} />
      {all.map((x, k) => (
        <Sec key={x.id} className={`${lineFill[x.color]} line-row overflow-hidden`} style={{ '--row': k } as React.CSSProperties}><Drive />
          <To href={`/lines/${x.slug}`} l={l} className={`${pad} group block py-10 md:py-14`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-8"><h2 className="text-[clamp(2rem,5.4vw,5.4rem)] font-extrabold leading-[1.25] decoration-[8px] underline-offset-[14px] group-hover:underline">{x[l === 'ar' ? 'nameAr' : 'nameEn']}</h2><p className="font-display text-xl font-bold md:text-3xl">{modeName(x.mode, l)}، {t(`${num(x.stops.at(-1)?.minute ?? 0, l)} دقيقة`, `${x.stops.at(-1)?.minute ?? 0} min`)}</p></div>
            <div className="line-track relative mt-8 h-24 md:mt-12"><span aria-hidden className="line-bar absolute inset-x-0 top-4 h-4 origin-left rounded-full bg-current rtl:origin-right" />{x.stops.map((s, i) => { const at = s.minute / (x.stops.at(-1)?.minute || 1); return <span key={s.pointId} className={`line-stop absolute top-0 grid w-20 justify-items-center text-center md:w-36 ${i === 0 ? '-ms-5 md:-ms-0 md:justify-items-start md:text-start' : i === x.stops.length - 1 ? '-ms-[3.6rem] md:-ms-36 md:justify-items-end md:text-end' : '-ms-10 md:-ms-[4.5rem]'} ${i % 2 ? 'max-md:pt-0' : ''}`} style={{ insetInlineStart: `${at * 100}%`, '--at': at } as React.CSSProperties}><i className="size-12 rounded-full border-[11px] border-[#2b0f25] bg-white" /><b className={`mt-1 font-display text-sm leading-tight md:text-2xl ${i > 0 && i < x.stops.length - 1 && i % 2 ? 'max-md:mt-7' : ''}`}>{s[l]}</b></span>; })}</div>
          </To></Sec>))}
      <Calendar className="bg-pistachio text-on-line" title={t('الخط بيتفتح إزاي؟', 'How does a line open?')} items={[[t('ناس كفاية', 'Enough people'), t('مشاوير منتظمة لناس متحقّق منهم في الاتجاهين، مش اتجاه واحد.', 'Regular trips by verified people both ways, not just one.')], [t('نقط نعرفها', 'Points we know'), t('نقط لقاء عامة ومنوّرة، ومحل شريك واحد على الأقل يمسك الطرد لو حد اتأخر.', 'Public, well-lit meeting points and at least one partner shop to hold a parcel when someone is late.')], [t('أسبوعين تجربة', 'Two weeks of trial'), t('طرود حقيقية قليلة، وبنقيس الوقت الفعلي قبل ما نكتب ميعاد.', 'A few real parcels, measuring real times before we write any promise.')], [t('أو يستنى', 'Or it waits'), t('لو العدد قلّ، بنقفل الخط بدل ما نوعد عليه. وبنقولك.', 'If numbers drop we close the line and tell you, and do not keep promising on it.')]]} />
      <Sec className="grid bg-[#efe6da] text-[#2b0f25] lg:grid-cols-2"><Pic img={micro} l={l} sizes="(min-width: 1024px) 50vw, 100vw" className="size-full object-cover" /><div className="px-4 py-14 md:px-12 md:py-20"><H2>{t('سكتك مش هنا؟', 'Is your way missing?')}</H2><p className="mb-6 mt-4 text-xl">{t('اكتب من فين لفين وإمتى. أكتر سكة بتتطلب هي اللي بنفتحها بعد كده.', 'Tell us from where, to where and when. The most requested one opens next.')}</p><LeadForm kind="contact" preset={t('طلب خط جديد:', 'New line request:')} ask={t('من فين لفين؟ وبتركب إمتى؟', 'From where to where, and when do you ride?')} button={t('ابعت سكتي', 'Send my route')} /></div></Sec>
      <Questions l={l} title={t('عن الخطوط', 'About the lines')} items={[{ q: t('إنتوا تابعين للمترو أو النقل العام؟', 'Are you part of the metro or public transport?'), a: t('لأ، ومفيش بينا وبينهم اتفاق. إحنا شبكة ناس بتركب المواصلات العادية، وبتلتزم بقواعد كل وسيلة في حجم الشنط والأمان.', 'No, and we have no agreement with them. We are a network of people using ordinary transport, who follow each operator’s rules on bags and safety.') }, { q: t('أقدر أسلّم في محطة في النص؟', 'Can I use a stop in the middle?'), a: t('أيوه، أي نقطة على الخط. والمحرّك بيشوف كمان النقط القريبة منه بدقايق.', 'Yes, any point on the line. The engine also considers points a few minutes away.') }, { q: t('ينفع الطرد ياخد خطين؟', 'Can a parcel use two lines?'), a: t('أيوه، بيبدّل في محل شريك بين راكبين. كل تسليم بختم وكود، وإنت شايف الطرد مع مين.', 'Yes, it changes at a partner shop between two riders. Each hand-over has a seal check and a code, and you see who holds it.') }]} />
      <NextStop l={l} title={t('أنهي خط بتركبه كل يوم؟', 'Which line do you ride every day?')} href="/sign-in?join=commuter" action={t('ضيف مشوارك', 'Add your trip')} next="/points" tone="aubergine" ride="bus" />
    </>
  );
}
