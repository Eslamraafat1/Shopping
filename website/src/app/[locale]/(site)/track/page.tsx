import { here } from '@/server/site';
import { setRequestLocale } from 'next-intl/server';
import { Plain } from '@/components/site/go';
import { Crumbs, H2, NextStop, pad, Questions, Sec } from '@/components/pages/base';
import { Lookup } from '@/components/pages/track/lookup';
import { Pic } from '@/components/ui/pic';
import meeting from '@/images/point-meeting';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import { Hop } from '@/components/scenes/mid';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/track', { title: t('تتبّع طردك بالكود', 'Track your parcel'), description: t('اكتب كود التتبّع من رسالة البراند، وشوف الطرد فين، وهات كود الاستلام، أو غيّر الميعاد.', 'Enter the code from the shop’s message to see where the parcel is, get your hand-over code or change the time.') }, { og: 'track' }); }
export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l); setRequestLocale(l);
  return (
    <>
      <Sec className="flex min-h-[calc(100svh-var(--head))] flex-col justify-between overflow-hidden bg-mango pt-6 text-on-line"><div className={pad}><Crumbs l={l} trail={[{ name: t('تتبّع طرد', 'Track a parcel'), path: '/track' }]} /><h1 className="mb-10 mt-6 max-w-5xl text-[clamp(2.8rem,min(7vw,13svh),8rem)] font-extrabold leading-[1.13]">{t('الطرد فين دلوقتي؟', 'Where is it now?')}</h1><Lookup /></div><Hop l={l} /></Sec>
      <Sec className="grid lg:grid-cols-[1fr_1.1fr]"><div className="px-4 py-14 md:px-10 md:py-24 xl:px-16"><H2>{t('من غير حساب ولا تطبيق', 'No account, no app')}</H2><ul className="mt-8 grid gap-6 text-xl">{[[t('شوف', 'See'), t('الطرد في أنهي خطوة، وهيوصل قبل إمتى.', 'which step it has reached and when it arrives.')], [t('هات الكود', 'Get your code'), t('بآخر ٤ أرقام من موبايلك. قوله بعد ما تراجع الختم.', 'with the last 4 digits of your phone. Say it after checking the seal.')], [t('غيّر', 'Change'), t('النقطة قبل ما الطرد يتحرك، أو الميعاد لو فاتك.', 'the point before it moves, or the time if you missed it.')], [t('بلّغ', 'Report'), t('عن ختم مكسور أو حاجة ناقصة، وإنسان بيرد.', 'a broken seal or something missing, and a person answers.')]].map(([a, b]) => <li key={a} className="border-t-4 border-ink pt-3"><b className="font-display text-3xl font-extrabold">{a}</b> {b}</li>)}</ul></div><Pic img={meeting} l={l} sizes="(min-width: 1024px) 52vw, 100vw" className="size-full object-cover" /></Sec>
      <Questions l={l} className="bg-surface" title={t('مش لاقي الكود؟', 'Cannot find the code?')} items={[{ q: t('الكود بييجي منين؟', 'Where does the code come from?'), a: t('من البراند اللي اشتريت منه، في رسالة واتساب أو SMS أو إيميل. لو ماوصلتكش، اسأل البراند برقم الأوردر.', 'From the shop you bought from, by WhatsApp, SMS or email. If it has not arrived, ask the shop with your order number.') }, { q: t('ليه مش باين مكان الشخص على الخريطة؟', 'Why can I not see the person on a map?'), a: t('لأننا مابنتتبّعوش. بتشوف الطرد وصل لأنهي خطوة ونقطة، ودي المعلومة اللي بتهمك.', 'Because we do not track them. You see which step and point the parcel has reached, which is what matters to you.') }, { q: t('حد تاني يقدر يستلم بدالي؟', 'Can someone else collect it?'), a: t('أيوه، لو معاه الكود والمبلغ لو فيه تحصيل. اديله الكود إنت بنفسك.', 'Yes, if they have the code, and the cash if any is due. Give them the code yourself.') }]} />
      <Sec className={`${pad} pb-14`}><Plain href="/help/track-and-change-point" l={l}>{t('كل اللي تقدر تعمله من صفحة التتبّع', 'Everything you can do from the tracking page')}</Plain></Sec>
      <NextStop l={l} title={t('عجبتك الفكرة؟ إنت كمان رايح.', 'Like the idea? You are going somewhere too.')} href="/sign-in?join=commuter" action={t('ضيف مشوارك', 'Add your trip')} next="/how-it-works" tone="sky" ride="bag" />
    </>
  );
}
