import { here } from '@/server/site';
import { setRequestLocale } from 'next-intl/server';
import { Go, Plain } from '@/components/site/go';
import { Crumbs, H2, NextStop, pad, Questions, Sec } from '@/components/pages/base';
import { Phones } from '@/components/pages/phones';
import { Pic } from '@/components/ui/pic';
import { Qr } from '@/components/ui/qr';
import { brand } from '@/config/brand';
import straps from '@/images/app-straps';
import { tFor } from '@/lib/pair';
import { pageMeta, urlOf } from '@/lib/seo';
import { Peek } from '@/components/scenes/mid';
import { company } from '@/config/company-facts';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/app', { title: t(`تطبيق ${brand.name.ar}`, `The ${brand.name.en} app`), description: t('مشوارك وطرودك وأرباحك في تطبيق واحد، للي ماشي وللمحل وللنقطة الشريكة، بالعربي والإنجليزي.', 'Your trips, parcels and earnings in one app, for commuters, shops and partner points, in Arabic and English.') }, { og: 'app' }); }
export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l), own = company().stores, stores: [string, string][] = [...(own.ios ? [['App Store', own.ios] as [string, string]] : []), ...(own.android ? [['Google Play', own.android] as [string, string]] : [])]; setRequestLocale(l);
  return (
    <>
      <Sec className={`${pad} grid gap-8 bg-[#efe6da] pb-4 pt-6 text-[#2b0f25] lg:grid-cols-[1.6fr_1fr] lg:items-end`}><div><Crumbs l={l} trail={[{ name: t('التطبيق', 'The app'), path: '/app' }]} /><h1 className="mt-5 text-[clamp(2.8rem,min(7vw,13svh),8rem)] font-extrabold leading-[1.13]">{t('إيد في الماسكة، وإيد في شغلك.', 'One hand on the strap. One on your day.')}</h1></div>
        <div className="flex items-center gap-6 pb-4"><Qr value={urlOf(l, '/sign-in')} label={t(`كود يفتح ${brand.name.ar} على موبايلك`, `A code that opens ${brand.name.en} on your phone`)} className="w-32 shrink-0 border-[7px] border-[#2b0f25] max-md:hidden md:w-44" /><div><p className="text-xl leading-relaxed">{stores.length ? t('نزّله من المتجر، أو افتح حسابك من المتصفح.', 'Get it from the store, or open your account in the browser.') : t('التطبيق بينزل المتاجر مع التشغيل. حسابك شغال من النهارده على متصفح موبايلك.', 'The app reaches the stores at launch. Your account works today in your phone’s browser.')}</p><div className="mt-4 flex flex-wrap gap-3">{stores.map(([n, u]) => <a key={n} href={u} className="inline-flex min-h-14 items-center rounded-full bg-[#2b0f25] px-7 font-display text-xl font-bold text-white"><bdi>{n}</bdi></a>)}{stores.length ? null : <Go href="/sign-in" l={l} className="bg-[#2b0f25]! text-white!">{t('افتح من المتصفح', 'Open in the browser')}</Go>}</div></div></div></Sec>
      <Sec label={t('شاشات من التطبيق', 'Screens from the app')}><Phones l={l} /></Sec>
      <Sec className={`${pad} py-16 md:py-28`}><H2 className="max-w-5xl">{t('حساب واحد، وكل واحد بيشوف شغله', 'One account, and each person sees their own work')}</H2><Peek l={l} items={[[t('ماشي في سكتي', 'I am on my way'), t('ارسم مشوارك مرة. العرض بييجي بالأجر والمكان والوقت، وتقبله أو تسيبه بسحبة.', 'Draw your trip once. An offer arrives with the pay, place and time, and you take it or leave it with a swipe.')], [t('عندي محل', 'I have a shop'), t('شحنة جديدة في أقل من دقيقة، وصورة وختم من الكاميرا، وتتابع لحد ما الفلوس ترجع.', 'A new shipment in under a minute, photo and seal by camera, followed until the money is back.')], [t('محلي نقطة', 'My shop is a point'), t('امسح، راجع، حط على الرف. وفي آخر اليوم الكاش محسوب.', 'Scan, check, put it on the shelf. At closing, the cash is already counted.')], [t('مستني طرد', 'I am waiting for one'), t('من غير حساب: امسح البوليصة أو افتح الرابط.', 'No account: scan the label or open the link.')]]} /></Sec>
      <Sec className="grid bg-[#6a1b52] text-white lg:grid-cols-[1.2fr_1fr]"><Pic img={straps} l={l} sizes="(min-width: 1024px) 55vw, 100vw" className="size-full object-cover" /><div className="px-4 py-14 md:px-12 md:py-24"><H2>{t('معمول للزحمة', 'Made for a crowded ride')}</H2><ul className="mt-6 grid gap-4 text-xl leading-relaxed"><li>{t('زراير كبيرة تحت إبهامك، وتشتغل بإيد واحدة.', 'Large buttons under your thumb, for one hand.')}</li><li>{t('النت قطع في النفق؟ التسليم بيتحفظ ويتبعت لوحده أول ما يرجع.', 'Lost signal in the tunnel? The hand-over is kept and sent by itself when it returns.')}</li><li>{t('زرار أمان في كل شاشة وانت شايل طرد.', 'A safety button on every screen while you carry.')}</li><li>{t('مابيتتبّعكش: بيسجّل النقط، مش خطواتك.', 'It does not track you: it records points, not your steps.')}</li></ul></div></Sec>
      <Questions l={l} title={t('عن التطبيق', 'About the app')} items={[{ q: t('هياخد صلاحيات إيه؟', 'Which permissions does it ask for?'), a: t('الكاميرا للمسح والصور، والإشعارات للعروض، والمكان مرة واحدة بس لو اخترت «فاضي دلوقتي». وكل صلاحية بتتطلب في وقتها وبسببها.', 'The camera for scanning and photos, notifications for offers, and location once, only if you choose “free right now”. Each is asked for when needed, with the reason.') }, { q: t('لازم التطبيق عشان أشتغل؟', 'Do I need the app to carry?'), a: t('لأ. نفس الحساب شغال من متصفح الموبايل، والأكواد بتتكتب بإيدك.', 'No. The same account works in a phone browser, where you type the codes.') }, { q: t('أمسح حسابي إزاي؟', 'How do I delete my account?'), a: t('من «الحساب» جوه التطبيق، أو من صفحة حذف الحساب على الموقع.', 'From Account in the app, or from the delete account page on this site.') }]} />
      <Sec className={`${pad} pb-14`}><Plain href="/delete-account" l={l}>{t('صفحة حذف الحساب', 'The delete account page')}</Plain></Sec>
      <NextStop l={l} title={t('المشوار الجاي عليه أجرة.', 'Your next trip can pay.')} href="/sign-in?join=commuter" action={t('ضيف مشوارك', 'Add your trip')} next="/commuters" tone="mango" ride="hands" />
    </>
  );
}
