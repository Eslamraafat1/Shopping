import { here } from '@/server/site';
import { setRequestLocale } from 'next-intl/server';
import { Plain } from '@/components/site/go';
import { Crumbs, H2, pad, Sec } from '@/components/pages/base';
import { Window } from '@/components/pages/window';
import { Desk } from '@/components/pages/window/desk';
import { brand } from '@/config/brand';
import { company } from '@/config/company-facts';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/contact', { title: t(`كلّم ${brand.name.ar}`, `Contact ${brand.name.en}`), description: t('سؤال أو مشكلة أو شغل بين شركتين: ابعت رسالتك وهيرد عليك إنسان في وقت الشغل.', 'A question, a problem or business between companies: send a message and a person answers in working hours.') }, { og: 'contact' }); }
export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l), c = company(); setRequestLocale(l);
  const ways: [string, string, string][] = [...(c.whatsapp ? [[t('واتساب', 'WhatsApp'), c.whatsapp, `https://wa.me/${c.whatsapp.replace(/\D/g, '')}`] as [string, string, string]] : []), ...(c.phone ? [[t('تليفون', 'Phone'), c.phone, `tel:${c.phone}`] as [string, string, string]] : []), ...(c.email ? [[t('إيميل', 'Email'), c.email, `mailto:${c.email}`] as [string, string, string]] : [])];
  return (
    <>
      <Sec className="bg-surface"><Window l={l}><Crumbs l={l} trail={[{ name: t('كلّمنا', 'Contact'), path: '/contact' }]} /><h1 className="mb-8 mt-4 text-[clamp(2.6rem,min(5.4vw,11svh),6rem)] font-extrabold leading-[1.16]">{t('قول. إحنا سامعين.', 'Go on. We are listening.')}</h1><Desk /></Window></Sec>
      {ways.length ? <Sec className="grid bg-mango text-on-line md:grid-cols-3">{ways.map(([n, v, href]) => <a key={n} href={href} className="block px-4 py-10 underline-offset-8 hover:underline md:px-10"><span className="font-display text-xl font-bold">{n}</span><bdi dir="ltr" className="block font-display text-3xl font-extrabold">{v}</bdi></a>)}</Sec> : null}
      <Sec className={`${pad} grid gap-12 py-16 md:py-24 lg:grid-cols-2`}><div><H2>{t('بيحصل إيه بعد ما تبعت؟', 'What happens after you send it?')}</H2><ol className="mt-6 grid gap-4 text-xl leading-relaxed"><li>{t('رسالتك بتتسجّل عندنا وبتوصل لصفحة الفريق، مش لصندوق منسي.', 'Your message is saved and appears on the team’s own page, not in a forgotten inbox.')}</li><li>{t('إنسان بيقراها ويرد على الإيميل أو الرقم اللي كتبته، في وقت الشغل.', 'A person reads it and answers the email or number you gave, in working hours.')}</li><li>{t('بنستخدم بياناتك في الرد بس.', 'We use your details only to answer you.')}</li></ol><Plain href="/privacy" l={l} className="mt-4">{t('سياسة الخصوصية', 'Privacy policy')}</Plain></div><div className="border-[10px] border-bad p-6 md:p-10"><H2>{t('طرد مقلقك دلوقتي؟', 'Worried about a parcel right now?')}</H2><p className="mt-5 text-xl leading-relaxed">{t('ماتستناش رد من هنا. من صفحة التتبّع أو زرار الأمان في التطبيق، البلاغ بيوقف الطرد على طول. وفي خطر حقيقي اتصل بالنجدة ١٢٢.', 'Do not wait for an answer here. A report from the tracking page, or the safety button in the app, freezes the parcel at once. In real danger, call the police on 122.')}</p><Plain href="/track" l={l} className="mt-4">{t('افتح صفحة التتبّع', 'Open the tracking page')}</Plain></div></Sec>
    </>
  );
}
