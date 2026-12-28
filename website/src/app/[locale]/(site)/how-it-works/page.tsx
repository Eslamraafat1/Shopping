import { brand } from '@/config/brand';
import { setRequestLocale } from 'next-intl/server';
import { Go, Plain } from '@/components/site/go';
import { Crumbs, Direct, H2, NextStop, pad, Questions, Sec } from '@/components/pages/base';
import { Drive } from '@/components/pages/drive';
import { Pic, type Img } from '@/components/ui/pic';
import phone from '@/images/app-phone';
import feature from '@/images/app-feature';
import morning from '@/images/morning-ride';
import shelf from '@/images/point-shelf';
import missed from '@/images/read-missed';
import packing from '@/images/read-packing';
import today from '@/images/read-same-day';
import owner from '@/images/shop-owner';
import carry from '@/images/step-carry';
import hand from '@/images/step-handover';
import match from '@/images/step-match';
import order from '@/images/step-order';
import seal from '@/images/step-seal';
import settle from '@/images/step-settle';
import strap from '@/images/app-straps';
import meeting from '@/images/point-meeting';
import student from '@/images/student';
import { tFor } from '@/lib/pair';
import { pageMeta } from '@/lib/seo';
import type { PageProps } from '../page-props';

export async function generateMetadata({ params }: PageProps) { const l = (await params).locale, t = tFor(l); return pageMeta(l, '/how-it-works', { title: t(`${brand.name.ar} بيشتغل إزاي؟ رحلة الطرد من أول لآخر`, `How ${brand.name.en} works, from order to hand-over`), description: t('الطرد بيركب مع حد متحقّق منه رايح نفس الاتجاه، بختم برقم وكود تسليم. تابع نفس الطرد من عين الراكب والبراند والعميل.', 'A parcel rides with a verified person already going that way, under a numbered seal and a hand-over code. Follow one parcel through three pairs of eyes.') }, { og: 'how-it-works' }); }

export default async function Page({ params }: PageProps) {
  const l = (await params).locale, t = tFor(l); setRequestLocale(l);
  const clock = l === 'ar' ? ['١٠:٢٠', '١٠:٢٤', '١١:٠٠', '٢:١٥', '٤:٤٠', '٤:٤١'] : ['10:20', '10:24', '11:00', '2:15', '4:40', '4:41'];
  const cams: { name: string; bg: string; shots: [Img, string][] }[] = [
    { name: t('الراكب', 'The commuter'), bg: 'bg-mango', shots: [[student, t('في المحاضرة. الموبايل ساكت.', 'In a lecture. The phone is quiet.')], [match, t('وصله طرد على سكته، وشايف الأجرة والحجم والوزن.', 'A parcel on their route, with fee, size and weight.')], [strap, t('قبل. المشوار زي ما هو.', 'Accepted. The trip stays the same.')], [carry, t('استلم من النقطة وركب.', 'Picks up at the point and gets on.')], [hand, t('سلّم، والمستلم قال الكود.', 'Hands over, the recipient says the code.')], [settle, t('الأجرة نزلت في المحفظة.', 'The fee is in the wallet.')]] },
    { name: t('البراند', 'The brand'), bg: 'bg-sky', shots: [[order, t('جاله أوردر من مدينة نصر.', 'An order comes in from Nasr City.')], [feature, t('شاف السعر والميعاد، وأكّد.', 'Sees price and time, and confirms.')], [seal, t('صوّر المحتوى وقفل بختم برقم.', 'Photographs the contents and seals them.')], [owner, t('سلّم الطرد ورجع لشغله.', 'Hands the parcel over, back to work.')], [packing, t('وصله تأكيد بالوقت والمكان.', 'Gets the time and place of delivery.')], [settle, t('التحصيل اتسجّل في كشف حسابه.', 'The collected cash is on the statement.')]] },
    { name: t('العميل', 'The customer'), bg: 'bg-pistachio', shots: [[phone, t('ضغط «اطلب».', 'Taps “order”.')], [phone, t('وصله رابط متابعة باسم البراند.', 'Gets a tracking link in the brand’s name.')], [morning, t('مكمّل يومه عادي.', 'Carries on with the day.')], [today, t('شايف إن الطرد في السكة.', 'Sees it is on the way.')], [meeting, t('قابل حد معروف في نقطة عامة.', 'Meets a known person at a public point.')], [shelf, t('ولو مش فاضي؟ يستناه في المحل.', 'Busy? It waits at the shop.')]] },
  ];
  return (
    <>
      <Sec className={`${pad} pb-10 pt-8 md:pb-16`}>
        <Crumbs l={l} trail={[{ name: t('بيشتغل إزاي', 'How it works'), path: '/how-it-works' }]} />
        <h1 className="mt-6 max-w-6xl text-[clamp(2.8rem,8.2vw,8.6rem)] font-extrabold leading-[1.12]">{t('طرد واحد. تلات عيون شايفينه.', 'One parcel. Three pairs of eyes.')}</h1>
        <p className="mt-6 max-w-3xl text-xl leading-relaxed md:text-2xl">{t('البراند بيطلب، والمحرّك بيدوّر على حد مشواره بيعدّي على النقطتين أصلًا. الطرد بيتقفل بختم مرقّم، وبيتسلّم بكود في نقطة عامة. تعالى نشوف نفس اليوم من تلات كاميرات في نفس اللحظة.', 'The brand places an order and the engine looks for someone whose trip already passes both points. The parcel is closed with a numbered seal and handed over with a code at a public point. Here is one day on three cameras at once.')}</p>
      </Sec>
      <Direct l={l} path="/how-it-works" />
      <Sec pin={5} label={t('ثلاث كاميرات', 'Three cameras')} className="bg-[#2b0f25] text-white">
        <Drive pin steps={6} />
        <div className="stage grid gap-1 md:grid-cols-3 live:grid-rows-3 md:live:grid-rows-1">
          {cams.map((c, k) => (
            <div key={c.name} className="relative overflow-hidden">
              <h2 className={`${c.bg} relative z-10 flex items-center justify-between px-4 py-1.5 font-display text-lg font-extrabold text-on-line md:px-6 md:py-3 md:text-3xl`}>{c.name}<span aria-hidden className="hidden size-3.5 animate-pulse rounded-full bg-bad motion-reduce:animate-none live:block" /></h2>
              <ol className="live:absolute live:inset-x-0 live:bottom-0 live:top-10 md:live:top-[3.9rem]">
                {c.shots.map(([img, text], i) => (
                  <li key={i} data-at={i} className="now-in relative grid grid-cols-[42%_1fr] items-center md:block live:absolute live:inset-0 live:opacity-0 live:data-past:opacity-100" style={{ '--from': k === 1 ? '-100%' : '100%' } as React.CSSProperties}>
                    <Pic img={img} l={l} alt="" sizes="(min-width: 768px) 34vw, 45vw" className="h-32 w-full object-cover md:h-60 live:h-full" />
                    <p className="bg-[#2b0f25] px-4 py-3 text-base font-semibold leading-snug md:text-xl max-md:live:grid max-md:live:h-full max-md:live:content-center md:live:absolute md:live:inset-x-0 md:live:bottom-0 md:live:px-6 md:live:py-6"><time className="block font-display text-2xl font-extrabold text-[#ffa91f] md:text-5xl">{clock[i]}</time>{text}</p>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </Sec>
      <Sec className="overflow-hidden bg-[#dfe8e8] py-16 text-[#2b0f25] md:py-28">
        <Drive />
        <div className={pad}><H2 className="max-w-4xl">{t('ولو مفيش حد رايح المشوار كله؟', 'And if nobody makes the whole trip?')}</H2><p className="mt-4 max-w-2xl text-xl">{t('بنقسمه على اتنين أو تلاتة، والطرد بيبدّل خطه في محل شريك فيه حد مستلم. وكل إيد بتسلّم التانية بختم وكود، زي ما يكون تسليم كامل.', 'We split it between two or three people, and the parcel changes lines at a staffed partner shop. Each hand passes to the next with a seal check and a code, as a full hand-over.')}</p></div>
        <svg viewBox="0 0 1200 330" className="mt-6 w-[190%] max-w-none md:w-full rtl:-scale-x-100 max-md:rtl:translate-x-0" fill="none" role="img" aria-label={t('خط برتقالي ينتهي عند محل شريك، ويبدأ منه خط أزرق حتى المستلم', 'A mango line ends at a partner shop, where a blue line starts towards the recipient')}>
          <path d="M-20 80H380l100 100h110" stroke="#ffa91f" strokeWidth="26" strokeLinejoin="round" /><path d="M590 180h130l90 90h410" stroke="#1fa9d6" strokeWidth="26" strokeLinejoin="round" /><rect x="535" y="120" width="120" height="120" rx="22" fill="#fff" stroke="#2b0f25" strokeWidth="13" /><path d="M560 165h70M560 195h70" stroke="#2b0f25" strokeWidth="10" />
          <circle r="25" fill="#ffa91f" stroke="#2b0f25" strokeWidth="10" style={{ offsetPath: "path('M-20 80H380l100 100h240l90 90h410')", offsetDistance: 'calc(8% + var(--p) * 84%)' }} />
        </svg>
        <p className={`${pad} max-w-3xl text-lg`}>{t('لو الثقة في الخطة أقل من اللازم، بنقول لأ من الأول بدل ما نوعد ونتأخر.', 'If the plan is not reliable enough we say no up front, rather than promise and run late.')}</p>
      </Sec>
      <Sec className={`${pad} py-16 md:py-28`}>
        <H2>{t('مين ماسك الطرد دلوقتي؟', 'Who is holding it right now?')}</H2>
        <p className="mt-4 max-w-3xl text-xl">{t('السؤال ده ليه إجابة واحدة في كل لحظة. ما فيش «في المخزن» ولا «مع الزميل».', 'That question always has one answer. Never “at the depot”, never “with a colleague”.')}</p>
        <div className="mt-10 overflow-x-auto" tabIndex={0} role="region" aria-label={t('جدول العهدة', 'Custody table')}><table className="w-full min-w-[46rem] border-collapse text-start text-lg"><thead><tr>{[t('اللحظة', 'Moment'), t('الطرد مع', 'Held by'), t('إيه اللي بيتسجّل', 'What is recorded')].map((x) => <th key={x} scope="col" className="border-b-[6px] border-ink py-3 text-start font-display text-2xl font-extrabold">{x}</th>)}</tr></thead><tbody>{([[t('قبل الاستلام', 'Before pickup'), t('البراند', 'The brand'), t('صورة المحتوى ورقم الختم', 'Photo of the contents and seal number')], [t('بعد الاستلام', 'After pickup'), t('الراكب', 'The commuter'), t('كود، مطابقة ختم، وقت ونقطة', 'Code, seal match, time and point')], [t('في محل شريك', 'At a partner shop'), t('المحل', 'The shop'), t('مسح الطرد عند الدخول والخروج', 'A scan in and a scan out')], [t('بعد التسليم', 'After hand-over'), t('العميل', 'The customer'), t('كود الاستلام، وتأكيد من الاتنين', 'Collection code, confirmed by both')]] as const).map((r) => <tr key={r[0]}>{r.map((x, i) => i ? <td key={x} className="border-b-2 border-grout py-4 pe-6">{x}</td> : <th key={x} scope="row" className="border-b-2 border-grout py-4 pe-6 text-start font-display text-xl font-bold">{x}</th>)}</tr>)}</tbody></table></div>
      </Sec>
      <Sec className="grid bg-mango text-on-line lg:grid-cols-2">
        <Pic img={missed} l={l} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] size-full object-cover" />
        <div className="grid content-center gap-5 px-4 py-14 md:px-12"><H2>{t('واليوم اللي مايمشيش زي ما اتخطط؟', 'And on the days that go sideways?')}</H2><dl className="grid gap-4 text-lg md:text-xl">{([[t('العميل ماجاش', 'The customer does not come'), t('بيتحدد ميعاد تاني، أو الطرد بيروح لمحل قريب، أو يرجع. والراكب أجرته محفوظة عن اللي شاله.', 'A new time is set, it goes to a nearby shop, or it returns. The commuter is still paid for what they carried.')], [t('الختم مش زي ما هو', 'The seal is not right'), t('ما حدش يستلم. بيتفتح بلاغ، والفلوس بتقف لحد ما بني آدم يراجع.', 'Nobody accepts it. A report opens and the money waits until a person has looked.')], [t('الراكب اعتذر', 'The commuter steps back'), t('قبل الاستلام: ببلاش، والطرد يرجع يدوّر على حد تاني.', 'Before pickup it is free, and the parcel looks for someone else.')]] as const).map(([a, b]) => <div key={a}><dt className="font-display text-2xl font-bold">{a}</dt><dd>{b}</dd></div>)}</dl></div>
      </Sec>
      <Sec className={`${pad} grid gap-10 py-16 md:py-28 lg:grid-cols-[1.2fr_1fr] lg:items-end`}>
        <div><H2>{t('إنت أنهي كاميرا؟', 'Which camera is yours?')}</H2><p className="mt-4 max-w-xl text-xl">{t('كل ناحية ليها شاشتها وخطواتها، والمحطة الأولى سهلة.', 'Each side has its own screen and steps, and the first stop is easy.')}</p></div>
        <div className="grid justify-items-start gap-3"><Go href="/commuters" l={l} tone="mango" big>{t('أنا بركب كل يوم', 'I ride every day')}</Go><Go href="/brands" l={l} tone="sky" big>{t('عندي براند', 'I run a brand')}</Go><Go href="/shipping-companies" l={l} tone="pistachio" big>{t('عندي شركة شحن', 'I run a shipping company')}</Go><Plain href="/track" l={l}>{t('مستني طرد؟ تتبّعه من هنا', 'Waiting for a parcel? Track it here')}</Plain></div>
      </Sec>
      <Questions l={l} className="bg-surface" title={t('أسئلة قبل ما نتحرك', 'Before we set off')} items={[
        { q: t(`هو ${brand.name.ar} شركة شحن؟`, `Is ${brand.name.en} a courier company?`), a: t('لأ. إحنا النظام اللي بيربط ناس مسافرة في مشاويرها العادية بطرود رايحة نفس الاتجاه، وبيثبت مين مسك إيه وإمتى، وبيحاسب كل طرف.', 'No. We are the system that connects people on their normal trips with parcels going the same way, proves who held what and when, and settles with every side.') },
        { q: t('ليه نقط عامة ومش باب البيت؟', 'Why public points and not doorsteps?'), a: t('عشان أمان الاتنين، وعشان المشوار ما يطولش. النقطة العامة معروفة ومنوّرة وفيها ناس، وعنوان بيتك ما بيتعرفش.', 'For the safety of both people, and to keep the trip short. A public point is known, lit and busy, and nobody learns your address.') },
        { q: t('بتختاروا مين يشيل الطرد على أساس إيه؟', 'How do you choose who carries a parcel?'), a: t('الوقت الزيادة على مشواره، وأمان الميعاد، ومستوى الثقة، وانتظامه، ودوره بالعدل. وكل عرض مكتوب معاه ليه وصله.', 'Minutes added to their trip, how safe the deadline is, trust level, reliability and a fair turn. Every offer says why it reached that person.') }]} />
      <NextStop l={l} title={t('شفت الطرد. دلوقتي شوف مشوارك.', 'You have seen the parcel. Now look at your trip.')} href="/earnings" action={t('احسب مشوارك', 'Work out a trip')} next="/commuters" />
    </>
  );
}
