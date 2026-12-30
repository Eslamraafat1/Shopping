import { here } from '@/server/site';
import { setRequestLocale } from 'next-intl/server';
import { Plain } from '@/components/site/go';
import { Crumbs, H2, NextStop, pad, Questions, Sec } from '@/components/pages/base';
import { Code, Travel } from '@/components/pages/travel';
import { num } from '@/lib/format';
import { tFor } from '@/lib/pair';
import { pageMeta, siteUrl } from '@/lib/seo';
import type { PageProps } from '../page-props';

const create = (u: string) => `curl ${u}/api/v1/companies/$COMPANY_ID/shipments \\
  -H "Authorization: Bearer $BELMARRA_KEY" \\
  -H "Idempotency-Key: order-2041" \\
  -H "Content-Type: application/json" \\
  -d '{
    "reference": "2041",
    "category": "fashion",
    "description": "Cotton shirt, size M",
    "size": "S",
    "weightG": 400,
    "declaredValue": 45000,
    "cod": 45000,
    "originPointId": "meet-downtown",
    "destinationPointId": "meet-maadi",
    "recipientFirstName": "Mona",
    "recipientPhone": "+201000000000",
    "deadline": "2027-01-10T19:00:00Z"
  }'`;
const confirm = (u: string) => `curl -X POST ${u}/api/v1/shipments/$SHIPMENT_ID/confirm \\
  -H "Authorization: Bearer $BELMARRA_KEY" \\
  -H "Idempotency-Key: confirm-2041"`;
const event = `POST /your/webhook
belmarra-signature: t=1798300000000,v1=5f2c…
belmarra-delivery: 0d6f…

{
  "id": "…",
  "createdAt": "2026-12-26T15:06:40.000Z",
  "event": "shipment.delivered",
  "shipmentId": "…",
  "code": "4N9W9QWSBX59",
  "reference": "2041",
  "state": "delivered",
  "testMode": true
}`;
const verify = `import { createHmac, timingSafeEqual } from 'node:crypto';

export function isGenuine(rawBody, header, secret) {
  const m = /^t=(\\d+),v1=([0-9a-f]{64})$/.exec(header ?? '');
  if (!m || Math.abs(Date.now() - Number(m[1])) > 300_000) return false;
  const mine = createHmac('sha256', secret).update(\`\${m[1]}.\${rawBody}\`).digest();
  return timingSafeEqual(mine, Buffer.from(m[2], 'hex'));
}`;
const widget = (u: string, l: string) => `<div data-belmarra-from="meet-downtown"
     data-lang="${l}" data-color="#c2407e"></div>
<script async src="${u}/widget.js"></script>`;

export async function generateMetadata({ params }: PageProps) { const l = (await here(params)).locale, t = tFor(l); return pageMeta(l, '/developers', { title: t('المطوّرين: API وWebhooks وأداة المتجر', 'Developers: API, webhooks and shop widget'), description: t('واجهة برمجية لإنشاء الشحنات ومتابعتها، Webhooks موقّعة، مفاتيح تجريبية، وأداة جاهزة لصفحة المنتج.', 'An API to create and follow shipments, signed webhooks, test keys, and a ready widget for the product page.') }, { og: 'developers' }); }
export default async function Page({ params }: PageProps) {
  const l = (await here(params)).locale, t = tFor(l); setRequestLocale(l); const u = siteUrl();
  const errors: [number, string, string][] = [[401, 'unauthenticated', t('المفتاح ناقص أو اتلغى.', 'The key is missing or revoked.')], [403, 'forbidden', t('المفتاح مش بتاع الشركة دي.', 'The key does not belong to this company.')], [404, 'not_found', t('مفيش حاجة بالرقم ده.', 'Nothing has that id.')], [422, 'invalid', t('الطلب ناقص؛ details بتقول أنهي خانة.', 'Something is wrong in the request; details names the field.')], [422, 'prohibited_item', t('النوع ده مابيتشالش.', 'That category is never carried.')], [429, 'too_many_requests', t('استنى شوية وابعت تاني.', 'Wait a little, then send again.')]];
  return (
    <>
      <Sec className="bg-pistachio pb-14 pt-6 text-on-line md:pb-20"><div className={pad}><Crumbs l={l} trail={[{ name: t('المطوّرين', 'Developers'), path: '/developers' }]} /><div className="mb-10 mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-end"><h1 className="text-[clamp(2.7rem,min(6.4vw,12svh),7.4rem)] font-extrabold leading-[1.14]">{t('ابعت طلب. هيرجعلك بالميعاد.', 'Send a request. It comes back with a time.')}</h1><p className="text-xl leading-relaxed">{t('ده نداء حقيقي على شبكة تجريبية: من غير مفتاح ولا حساب. اختار نقطتين واسأل نقدر نوصل إمتى.', 'This is a real call, on a demo network, with no key and no account. Choose two points and ask when we can deliver.')}</p></div><Travel /></div></Sec>
      <Sec className={`${pad} py-16 md:py-28`}><H2 className="max-w-5xl">{t('أول شحنة في نداءين', 'Your first shipment in two calls')}</H2><div className="mt-10 grid gap-x-10 gap-y-8 lg:grid-cols-2"><div className="min-w-0"><p className="mb-4 text-xl">{t('اعمل مسودة. المبالغ بالقرش، والمفتاح من «الإعدادات» في لوحة الشركة.', 'Create a draft. Amounts are in piastres; the key comes from Settings in your dashboard.')}</p><Code label={t('١. اعمل الشحنة', '1. Create it')}>{create(u)}</Code></div><div className="min-w-0"><p className="mb-4 text-xl">{t('أكّدها، والمطابقة تبدأ. قبل التأكيد تقدر تعدّل أو تمسح.', 'Confirm it and matching begins. Until then it stays a draft.')}</p><Code label={t('٢. أكّدها', '2. Confirm it')}>{confirm(u)}</Code><p className="mt-6 text-xl leading-relaxed">{t('مفتاح', 'A')} <code dir="ltr" className="font-mono font-bold">bm_test_</code> {t('بيشتغل على شحنات تجريبية معزولة، و', 'key works on separate test shipments, and')} <code dir="ltr" className="font-mono font-bold">bm_live_</code> {t('على الحقيقي. احفظهم على السيرفر، مش في المتصفح.', 'on real ones. Keep both on your server, never in a browser.')}</p></div></div></Sec>
      <Sec className="bg-aubergine py-16 text-on-aubergine md:py-28"><div className={pad}><H2 className="max-w-5xl">{t('الطرد اتحرك؟ هنقولك إحنا.', 'The parcel moved? We tell you.')}</H2><div className="mt-10 grid gap-10 lg:grid-cols-2"><div className="min-w-0"><Code label={t('اللي بيوصلك', 'What arrives')}>{event}</Code></div><div className="min-w-0"><Code label={t('تتأكد إنه مننا (Node.js)', 'Check it is from us (Node.js)')}>{verify}</Code><ul className="mt-6 grid gap-3 text-xl"><li>{t('رد بـ2xx بسرعة، واشتغل بعدها.', 'Answer 2xx quickly, then do your work.')}</li><li>{t('لو ماردّتش، بنحاول ٨ مرات: بعد دقيقة، ٤، ١٦، وهكذا لحد يوم.', 'If you do not, we try 8 times: after 1 minute, 4, 16 and so on, up to a day.')}</li><li>{t('الرسالة ممكن توصل مرتين؛ اعتمد على رقمها id.', 'A message can arrive twice; use its id to skip repeats.')}</li></ul></div></div></div></Sec>
      <Sec className={`${pad} grid gap-12 py-16 md:py-28 lg:grid-cols-2 lg:gap-20`}><div><H2>{t('كرّر الطلب من غير خوف', 'Retry without fear')}</H2><p className="mt-6 text-xl leading-relaxed">{t('ابعت', 'Send an')} <code dir="ltr" className="font-mono font-bold">Idempotency-Key</code> {t('مع كل طلب بيغيّر حاجة. لو النت قطع وبعته تاني بنفس المفتاح، هترجعلك نفس النتيجة، ومش هتتعمل شحنة تانية.', 'with every call that changes something. If the network drops and you send it again with the same key, you get the same result, and no second shipment.')}</p></div><div><H2>{t('الأخطاء بتتكلم', 'Errors that explain')}</H2><p className="mt-6 text-xl">{t('كل خطأ شكله', 'Every error looks like')} <code dir="ltr" className="font-mono font-bold">{'{ error: { code, details } }'}</code></p><table className="mt-5 w-full border-collapse text-start text-lg"><tbody>{errors.map(([n, c, x]) => <tr key={c} className="border-t-4 border-ink align-top"><td className="py-3 pe-4 font-display text-3xl font-extrabold leading-none text-aubergine">{num(n, l)}</td><th scope="row" className="py-3 pe-4 text-start"><bdi dir="ltr" className="font-mono text-sm md:text-base">{c}</bdi></th><td className="py-3">{x}</td></tr>)}</tbody></table></div></Sec>
      <Sec id="widget" className="scroll-mt-20 bg-sky py-16 text-on-line md:py-28"><div className={`${pad} grid gap-10 lg:grid-cols-2`}><div className="min-w-0"><H2>{t('«هيوصلك إمتى؟» جوه صفحة المنتج', '“When will it arrive?” inside your product page')}</H2><p className="mt-5 text-xl leading-relaxed">{t('سطرين، من غير مفتاح. العميل بيختار نقطته، والأداة بتسأل الشبكة وبترد بميعاد حقيقي أو بتقول مش النهارده.', 'Two lines and no key. The shopper picks a point, and the widget asks the network and answers with a real time, or says not today.')}</p><div className="mt-8"><Code label={t('حطّه في صفحة المنتج', 'Put it in the product page')}>{widget(u, l)}</Code></div></div><iframe src={`/widget-preview.html?from=meet-downtown&lang=${l}&color=%23c2407e`} title={t('معاينة الأداة', 'Widget preview')} loading="lazy" className="h-72 w-full self-end border-[8px] border-[#2b0f25] bg-white" /></div></Sec>
      <Questions l={l} title={t('قبل ما تبدأ', 'Before you start')} items={[{ q: t('المرجع الكامل فين؟', 'Where is the full reference?'), a: t('في ملف OpenAPI 3.1 بيتولّد من نفس الكود اللي بيشغّل السيرفر، فمابيقدمش. افتحه في Postman أو أي أداة.', 'In an OpenAPI 3.1 file generated from the same code that runs the server, so it cannot fall behind. Open it in Postman or any tool.') }, { q: t('عندي Shopify أو WooCommerce، محتاج أبرمج؟', 'I use Shopify or WooCommerce. Must I write code?'), a: t('لأ. اربط المتجر من لوحة الشركة والأوردرات هتدخل كمسودات.', 'No. Connect the shop in your dashboard and orders come in as drafts.') }, { q: t('أقدر أجرّب من غير ما حد يتحرك؟', 'Can I test without anyone moving?'), a: t('أيوه، بمفتاح تجريبي. الشحنات بتاعته معزولة ومكتوب في كل إشعار testMode: true.', 'Yes, with a test key. Its shipments are kept apart and each webhook says testMode: true.') }]} />
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a JSON file, not a page */}
      <Sec className={`${pad} flex flex-wrap gap-x-10 gap-y-3 pb-16`}><a href="/api/docs" type="application/json" className="inline-flex min-h-11 items-center font-display text-2xl font-extrabold underline decoration-mango decoration-4 underline-offset-8">{t('ملف OpenAPI', 'The OpenAPI file')}</a><Plain href="/help/connect-your-shop" l={l}>{t('اربط متجرك خطوة بخطوة', 'Connect your shop, step by step')}</Plain></Sec>
      <NextStop l={l} title={t('هات مفتاح تجريبي وابدأ.', 'Get a test key and start.')} href="/sign-in?join=company" action={t('افتح حساب شركة', 'Open a company account')} next="/platform" tone="mango" ride="pile" />
    </>
  );
}
