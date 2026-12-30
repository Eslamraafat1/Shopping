import { here } from '@/server/site';
import { brand } from '@/config/brand';
import { setRequestLocale } from 'next-intl/server';
import { Crumbs, H2, NextStop, pad, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { Lit } from '@/components/scenes/shared';
import { Zoom } from '@/components/pages/zoom';
import { Pic } from '@/components/ui/pic';
import last from '@/images/last-stop';
import owner from '@/images/shop-owner';
import { Tifo } from '@/components/worlds/sections';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import { Signs } from '@/components/scenes/mid';
import { Parade } from '@/components/scenes/heroes';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/about', { title: t(`الفكرة ورا ${brand.name.ar}`, `The idea behind ${brand.name.en}`), description: t('ليه نشغّل رحلة جديدة لكل طرد والناس رايحة أصلًا؟ دي الفكرة، وده اللي بنلتزم بيه.', 'Why start a new journey for each parcel when people are already going? The idea, and what we hold ourselves to.') }, { og: 'about' }); }
export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l); setRequestLocale(l);
  const hold: [string, string][] = [[t('مانخترعش مشوار', 'We do not invent a trip'), t('لو مفيش حد رايح، بنقولك مش النهارده. مابنزقّش حد يلف عشان طرد.', 'If nobody is going, we say not today. We never push someone to detour for a parcel.')], [t('الأجر قبل الموافقة', 'Pay before you say yes'), t('الرقم اللي بتشوفه في العرض هو اللي بتاخده. ومابنوعدش بدخل شهري.', 'The amount in the offer is the amount you get. And we promise no monthly income.')], [t('الخصوصية في الأساس', 'Privacy from the ground up'), t('مشوارك مايتعرضش لحد، وبيتك مايتكتبش، والأرقام مخفية.', 'Your trip is shown to nobody, your home is never written down, and phone numbers are hidden.')], [t('السجل مايتمسحش', 'The record is not erased'), t('كل تسليم وكل جنيه له سطر. الغلط بيتصلّح بسطر جديد، مش بمسح القديم.', 'Every hand-over and every pound has a line. A mistake is corrected with a new line, not by erasing the old one.')]];
  return (
    <>
      <Sec className="flex flex-col justify-between overflow-hidden bg-mango text-on-line lg:min-h-[calc(100svh-var(--head))]"><div className={`${pad} grid gap-6 pt-6 lg:grid-cols-[1.7fr_1fr] lg:items-end`}><div><Crumbs l={l} trail={[{ name: t('الفكرة', 'The idea'), path: '/about' }]} /><h1 className="mt-5 text-[clamp(2.8rem,min(7vw,13svh),8.2rem)] font-extrabold leading-[1.13]">{t('المدينة رايحة كده كده.', 'The city is going anyway.')}</h1></div><p className="text-xl leading-relaxed">{t('كل طرد النهارده بيشغّل رحلة جديدة: موتوسيكل يطلع، ومشوار يتعمل من الصفر. وجنبه آلاف الناس ماشيين نفس السكة وإيدهم فاضية.', 'Today each parcel starts a new journey: a motorbike sets off, a trip is made from nothing. Beside it, thousands of people travel the same way with empty hands.')}</p></div><Parade l={l} back className="mt-6 h-[46svh]! border-b-[14px] border-[#2b0f25]" /></Sec>
      <Sec pin={5} label={t('من شخص واحد لمدينة', 'From one person to a city')}><Drive pin steps={4} /><Zoom l={l} /></Sec>
      <Tifo l={l} />
      <Sec className={`${pad} py-16 md:py-32`}><Drive /><H2>{t('«بالمرّة» يعني إيه؟', 'What does “belmarra” mean?')}</H2><p className="mt-8 max-w-[82rem] font-display text-[clamp(1.7rem,3.7vw,3.9rem)] font-bold leading-[1.6]"><Lit>{t('كلمة بنقولها كل يوم: «إنت نازل؟ هات عيش بالمرّة». يعني من غير ما تتعب، وإنت ماشي أصلًا. ده المنتج كله في كلمة.', 'Egyptians say it every day: “Going out? Get bread, belmarra.” It means while you are at it, with no extra trouble, since you are going anyway. That is the whole product in one word.')}</Lit></p></Sec>
      <Sec className="grid bg-pistachio text-on-line lg:grid-cols-[1.15fr_1fr]"><Pic img={owner} l={l} sizes="(min-width: 1024px) 55vw, 100vw" className="size-full object-cover" /><div className="px-4 py-14 md:px-12 md:py-24"><H2>{t('الفكرة كلها في سؤال', 'The whole idea is one question')}</H2><p className="mt-6 text-xl leading-relaxed">{t('عندك أوردر لحد في حلوان، والتوصيل بياكل نص المكسب. وفي نفس اللحظة قريبك راكب مترو حلوان. ليه الطرد يستنى عربية؟', 'You have an order for someone in Helwan, and delivery eats half the profit. At that very moment your cousin is on the Helwan metro. Why should the parcel wait for a van?')}</p><p className="mt-4 text-xl leading-relaxed">{t('الفرق بين الجميل ده وشبكة تعتمد عليها هو الثقة: هوية، وختم، وكود، وسجل، وحد يرد لو حاجة غلطت. ده اللي بنبنيه.', 'What separates that favour from a network you can rely on is trust: identity, a seal, a code, a record, and someone who answers when it goes wrong. That is what we build.')}</p></div></Sec>
      <Sec className={`${pad} overflow-hidden bg-sky pb-24 pt-16 text-on-line md:pb-32 md:pt-28`}><H2 className="mb-28 max-w-5xl md:mb-32">{t('أربع حاجات مانتنازلش عنها', 'Four things we do not trade away')}</H2><Signs l={l} items={hold} /></Sec>
      <Sec className="grid bg-[#2b0f25] text-white lg:grid-cols-[1fr_1.15fr]"><div className="px-4 py-14 md:px-12 md:py-24"><H2>{t('إحنا فين دلوقتي', 'Where we are now')}</H2><ul className="mt-8 grid gap-5 text-xl leading-relaxed"><li>{t('البداية من القاهرة الكبرى، على الخطوط اللي زحمتها معروفة.', 'We begin in Greater Cairo, on the lines whose crowds everyone knows.')}</li><li>{t('الشبكة والأرقام اللي على الموقع تجريبية لحد التشغيل، ومكتوب جنبها كده.', 'The network and figures on this site are samples until launch, and are labelled as such.')}</li><li>{t('مش بنقول إننا شركاء مع أي جهة نقل أو رقابة. لو حصل هنعلنه بورقته.', 'We claim no partnership with any transport operator or authority. If one happens, we will announce it with the paper to show.')}</li><li>{t('التصميم جاهز لبلاد تانية: عملة ولغة ومواصلات كل بلد إعدادات، مش مشروع جديد.', 'The design is ready for other countries: currency, language and transport are settings for each one, not a new project.')}</li></ul></div><Pic img={last} l={l} sizes="(min-width: 1024px) 55vw, 100vw" className="size-full object-cover" /></Sec>
      <NextStop l={l} title={t('رايح فين بكرة الصبح؟', 'Where are you going tomorrow morning?')} href="/sign-in?join=commuter" action={t('ضيف مشوارك', 'Add your trip')} next="/contact" tone="pistachio" ride="metro" />
    </>
  );
}
