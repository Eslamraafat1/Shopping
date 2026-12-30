# دليل تسليم بالمرّة

[English version below](#belmarra-handover)

## 1. اللي معاك

| الفولدر | فيه إيه |
| --- | --- |
| `website` | الموقع العام بالعربي والإنجليزي، ولوحات الشركة وشركة الشحن والمحل والماشي والإدارة، والـ API |
| `mobile-app` | تطبيق أندرويد وآيفون، بيشتغل على نفس الـ API |

المنتج شغال كامل من غير أي حسابات خارجية: الرسايل بتتكتب في شاشة السيرفر، والدفع صفحة تجريبية. قبل الإطلاق الحقيقي لازم تركّب الخدمات اللي في الجزء 6.

## 2. تشغّله على جهازك

محتاج Node.js 22 أو أحدث.

```bash
cd website
npm ci
npm run setup
npm run dev
```

افتح http://localhost:4310.

`setup` بيعمل قاعدة بيانات في فولدر `.data` ويحط فيها بيانات تجريبية، وبيكتب ملف `.env.local` فيه سر المهام الدورية. عشان المهام دي تشتغل لوحدها (تدوير على مشاوير، تذكيرات، إشعارات)، افتح شاشة تانية:

```bash
cd website
npm run jobs
```

التطبيق:

```bash
cd mobile-app
npm ci
npm run export:web
cd ../website
npx tsx ../mobile-app/scripts/local-server.mts
```

ده بيفتح التطبيق في المتصفح على http://localhost:4320 ومعاه نفس الـ API وبيانات تجريبية. على موبايل حقيقي محتاج نسخة تطوير من EAS، شوف الجزء 8.

### الحسابات التجريبية

كلمة السر للكل: `belmarra-demo-2026`

| الدور | الإيميل | بيفتح |
| --- | --- | --- |
| إدارة | `admin@demo.belmarra.test` | `/ar/admin` |
| حسابات | `finance@demo.belmarra.test` | `/ar/admin` |
| دعم | `support@demo.belmarra.test` | `/ar/admin` |
| ماشي بالمرّة | `commuter@demo.belmarra.test` | `/ar/me` |
| شركة | `company@demo.belmarra.test` | `/ar/company` |
| شركة شحن | `carrier@demo.belmarra.test` | `/ar/carrier` |
| محل شريك | `point@demo.belmarra.test` | `/ar/point` |

الحسابات والبيانات دي مابتتضافش أبدًا في وضع الإنتاج.

`npm run simulate` بيلعب يوم كامل بسرعة على قاعدة بيانات لوحده، ومابيلمسش بياناتك.

## 3. تغيّر الاسم والألوان والتواصل

كل بيانات البراند في ملف واحد: `website/src/config/brand.ts`. فيه الاسم والشعار الكتابي والدومين والإيميل والتليفون وواتساب والسوشيال والكيان القانوني ولينكات المتاجر.

1. عدّل الملف. أي قيمة `null` معناها إنها ناقصة، وبتظهر «يُستكمل» في الصفحات القانونية أو بتستخبى من الموقع.
2. انقل التغيير للتطبيق: `cd website` وبعدها `npm run contract:sync`.
3. لو غيّرت الاسم، ارسم صور المشاركة من جديد: شغّل الموقع، وبعدها `npm run og`.
4. ابني الموقع تاني.
5. الاسم بيتغير لوحده في الموقع والبوابات والرسايل والصفحات القانونية والتطبيق. تلات حاجات بس بتتغير بالإيد: نصوص المتاجر في `mobile-app/store.config.json` و`mobile-app/store/play.json`، وفقرة معنى الاسم في صفحة «عن بالمرّة»، والجمل اللي فيها كلمة «بالمرّة» بمعناها العادي زي «خد دي بالمرّة».

الألوان: متغيرات في أول `website/src/app/globals.css`، ونسختها في التطبيق في `mobile-app/src/config/tokens.ts`. فيه اختبار بيتأكد إن الكلام مقروء على الألوان، شغّله بعد أي تغيير: `npm test`.

الشعار: `website/src/components/brand` للموقع، و`mobile-app/src/ui/logo.tsx` للتطبيق، وبعدها `npm run assets` جوه `mobile-app`.

## 4. تغيّر الأسعار والمحتوى من غير مبرمج

من لوحة الإدارة:

- **الأسعار والعمولة:** سعر كل حجم، الكيلو الزيادة، نصيب اللي شال والمحل والمنصة، والباقات.
- **المناطق والخطوط والنقط:** تضيف منطقة أو محطة أو محل.
- **سياسة الثقة:** إمتى المستوى يزيد أو ينقص، وحد الكاش.
- **أنظمة الشغل:** على المشوار، عند الطلب، والباقي.
- **استوديو الموقع:** الموقع نفسه قدامك. دوس على أي جملة أو صورة وغيّرها، أو غيّر الألوان وبيانات الشركة، أو اقفل محطة من الصفحة الرئيسية. مفيش حاجة بتظهر للناس قبل ما تدوس "انشر"، وكل نشرة بتتحفظ نسخة تقدر ترجع لها. مقالات المساعدة الطويلة، والنصوص القانونية، والرسومات، والأرقام المحسوبة مش بتتعدل من هنا.
- **الجرنال:** تكتب مقالات، تعدّلها وتنشرها، وتشوف شكلها وإنت بتكتب.
- **الإعلان وصفحات الخطوط:** إعلان فوق الموقع، ونصوص صفحات الخطوط بالعربي والإنجليزي.
- **آراء الناس:** أضف رأي حقيقي بموافقة صاحبه، وهيظهر في صفحتي البراندات والماشيين. الموقع فاضي منها عن قصد، ومفيهوش آراء ولا أرقام مخترعة.

السعر بيثبت وقت إنشاء الشحنة، فتغييره مابيأثرش على اللي فات.

## 5. النشر

### أول حاجة: القيم المطلوبة

كل المتغيرات مشروحة في `website/.env.example`. أربعة لازم في الإنتاج:

| المتغير | تجيبه منين |
| --- | --- |
| `APP_URL` | عنوان الموقع، زي `https://your-domain.com`، من غير شرطة في الآخر |
| `APP_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `CRON_SECRET` | نفس الأمر، قيمة تانية |
| `DATABASE_URL` | من شركة قاعدة البيانات (PostgreSQL 15 أو أحدث) |

**احفظ نسخة من `APP_SECRET` في مكان آمن.** لو ضاع أو اتغيّر، أرقام التليفونات وصور البطايق المشفّرة مش هتتقري تاني.

### الطريقة أ: Vercel مع Postgres مُدار

**نسخة العرض الحالية:** https://belmarra.vercel.app، على باقات Vercel و Neon المجانية، وببيانات تجريبية. أي رفع على فرع `main` في GitHub بينشرها من جديد. كلمة سر الحسابات التجريبية منشورة، فماتحطش فيها بيانات حقيقية. قبل الإطلاق اعمل قاعدة بيانات جديدة بـ `--no-demo`، وشيل المتغير `NOINDEX`. رفع الصور والمستندات مش شغال فيها لحد ما تضيف مخزن S3.

1. اعمل قاعدة بيانات Postgres عند أي مزوّد، وخد لينك الاتصال.
2. اعمل مخزن ملفات خاص متوافق مع S3 (Cloudflare R2 مثلًا)، وحط `STORAGE_DRIVER=s3` وقيم `S3_*`. Vercel مابيحفظش ملفات على القرص.
3. ارفع الكود على مستودع خاص، واربطه بمشروع Vercel، وخلي Root Directory هو `website`.
4. ضيف المتغيرات كلها في إعدادات المشروع.
5. من جهازك، جهّز القاعدة مرة واحدة. حط `DATABASE_URL` بتاعة الإنتاج في `website/.env.production.local`، وشغّل:

   ```bash
   cd website
   node --env-file=.env.production.local node_modules/tsx/dist/cli.mjs scripts/setup.mts --no-demo
   ```

   كرّر الأمر ده بعد أي تحديث فيه ملفات جديدة في `drizzle`.
6. انشر. المهام الدورية (المطابقة، الإشعارات، الفواتير) مواعيدها في `website/vercel.crons.json`، ومنها مهام كل دقيقة محتاجة باقة Vercel Pro. لو معاك الباقة، حط `crons` بتاعته مكان اللي في `vercel.json`. لو لأ، خلي أي خدمة مواعيد تنادي نفس العناوين بـ `Authorization: Bearer CRON_SECRET`. `vercel.json` فيه المهام اليومية بس، ودي شغالة على الباقة المجانية. ومن غير مهام كل دقيقة، حط `JOBS_AFTER_REQUESTS=1` والمطابقة والإشعارات هتشتغل بعد أي حركة على الموقع أو التطبيق. لو مفيش أي حركة خالص، بيستنوا أول زائر.

### الطريقة ب: سيرفر خاص بـ Docker

1. نزّل Docker على السيرفر وانقل فولدر `website`.
2. انسخ `.env.example` باسم `.env`، واملأ القيم المطلوبة، وسيب `DATABASE_URL`، وضيف `DB_PASSWORD` بحروف وأرقام بس.
3. شغّل:

   ```bash
   docker compose up -d --build
   ```

   ده بيشغّل القاعدة، ويجهّز الجداول، ويشغّل الموقع والمهام الدورية.
4. حط قدامه Caddy أو Nginx بشهادة HTTPS على بورت 4310. Caddy بيظبط العناوين لوحده. مع Nginx زوّد `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` عشان حدود المحاولات تتحسب لكل زائر لوحده. لو قدامه كمان Cloudflare خلّي `TRUSTED_PROXIES=2`.

Docker مش متركّب على الجهاز اللي اتبنى عليه المشروع، فالصورة نفسها ما اتجربتش. جرّبها على سيرفر تجريبي الأول.

### أول حساب إدارة

سجّل حساب عادي من الموقع، وبعدها من فولدر `website` ومعاك نفس `DATABASE_URL`:

```bash
npm run staff -- you@your-domain.com admin
```

مع Docker: `docker compose run --rm setup npm run staff -- you@your-domain.com admin`

بعد كده تدّي الأدوار لغيرك من «الحسابات والأدوار».

### النسخ الاحتياطي

- **قاعدة البيانات:** نسخة كل يوم، واحتفظ بـ 30 يوم. مع Docker: `docker compose exec db pg_dump -U belmarra belmarra > backup.sql`.
- **الملفات:** مخزن S3 أو فولدر `files` في Docker.
- **`APP_SECRET`:** منفصل عن الاتنين.
- جرّب ترجّع نسخة مرة كل شهر. النسخة اللي ما اتجربتش مش نسخة.

## 6. الخدمات الخارجية

في الإنتاج، أي خدمة لسه على الوضع التجريبي بترفض تشتغل بدل ما تتصرف غلط.

| الخدمة | بتعمل إيه | الإعداد |
| --- | --- | --- |
| Paymob | دفع في مصر | `PAYMENT_DRIVER=paymob` و `PAYMOB_*` |
| Tap | دفع في الخليج | `PAYMENT_DRIVER=tap` و `TAP_SECRET_KEY` |
| Twilio | كود الدخول، ومكالمات بتخفي الرقمين | `SMS_DRIVER=twilio`، `CALL_DRIVER=twilio`، `TWILIO_*` |
| WhatsApp Cloud API | لينك التتبع للمستلم | `WHATSAPP_DRIVER=cloud` و `WHATSAPP_*` |
| Resend | لينك كلمة السر الجديدة | `EMAIL_DRIVER=resend`، `RESEND_API_KEY`، `EMAIL_FROM` |
| Firebase | إشعارات أندرويد من غير حساب Expo | `PUSH_DRIVER=firebase` و `FIREBASE_SERVICE_ACCOUNT` |
| Expo | إشعارات آيفون، أو الاتنين لو بنيت بـ EAS | `PUSH_DRIVER=expo` |
| S3 | الصور والملفات الخاصة | `STORAGE_DRIVER=s3` و `S3_*` |

**عناوين إشعار الدفع:** `https://your-domain.com/api/hooks/payments/paymob` أو `/tap`.

**تشغيل إشعارات أندرويد بـ Firebase (ببلاش):**

**الطريقة السهلة على ويندوز:** دوس مرتين على `Firebase.cmd` في فولدر المشروع. هيفتحلك صفحة Google تدخل منها، ويعمل المشروع والتطبيقين، وبعدين يفتح صفحة المفتاح: دوس Generate new private key. الباقي عليه، وبعده الخطوة 7 بس. لو وقف في النص، شغّله تاني وهيكمّل من مكانه.

**الطريقة اليدوي:**

1. ادخل https://console.firebase.google.com بحساب Google، واعمل مشروع. Google Analytics مش مطلوب.
2. من Project settings ثم General ضيف تطبيقين Android: `app.belmarra.mobile` (نسخة المتجر) و `app.belmarra.mobile.dev` (نسخة التجربة).
3. نزّل `google-services.json` بعد إضافة التطبيقين، عشان يبقى فيه الاتنين.
4. من Service accounts دوس Generate new private key. الملف ده سر: ماتبعتهوش لحد وماترفعهوش على GitHub.
5. حط الملفين في فولدر برّه المشروع، زي `D:\belmarra-release\firebase`.
6. من فولدر `website`: `npm run firebase -- D:\belmarra-release\firebase` يراجع الملفين ويسأل Google. ضيف `--apply` وهو يحط الإعدادات على Vercel وملف التطبيق مكانه.
7. ارفع التغيير على GitHub. الموقع بينزل، والتطبيق بيتبني من جديد بالإشعارات. نزّل النسخة الجديدة ووافق على الإشعارات.

الكود متجرّب على مزوّد وهمي بس. أول إشعار حقيقي هيبقى بعد الخطوات دي.

**قالب واتساب** لازم Meta توافق عليه باسم `order_confirmed`، نوع Utility، باللغتين (`ar` و `en`):

> أهلًا {{1}}، طلبك من {{2}} اتأكد. تابعه وخد كود الاستلام من هنا: {{3}}
>
> Hello {{1}}, your order from {{2}} is confirmed. Follow it and get your collection code here: {{3}}

**لسه ما اتجربش مع الخدمات الحقيقية،** لأن مفيش حسابات: عنوان Paymob الأساسي، كل حالات Tap، شكل طلبات Resend و Twilio، شكل أوردر Shopify، ومزوّدي الصور. كلها متجرّبة على مزوّدين وهميين. جرّب كل واحدة بمفاتيح الاختبار بتاعتها قبل أي عملية حقيقية.

**التحويلات للناس يدوية:** لوحة الحسابات بتوريك مين ليه إيه، تحوّل من بنكك أو محفظتك، وتسجّل رقم العملية.

## 7. قبل ما تفتح للناس

- [ ] غيّرت كلمات السر التجريبية، أو ما ركّبتش البيانات التجريبية أصلًا
- [ ] HTTPS شغال و `APP_URL` هو نفس العنوان
- [ ] فيه حد في الدعم بيراجع أوراق الشركات: لوحة الإدارة، «الشركات»، افتح الشركة، شوف السجل التجاري أو بطاقة صاحبها، وبعدها «وثّق الشركة». النظام مابيوثّقش شركة ما رفعتش ورقة
- [ ] المهام الدورية بترد: لوحة الإدارة، «الإعدادات»
- [ ] عملية دفع تجريبية وصلت، ورسالة، وإشعار
- [ ] نسخة احتياطية اترجّعت بنجاح
- [ ] المحامي راجع الصفحات القانونية (الجزء 10)

## 8. رفع التطبيق على المتاجر

**من غير حساب Expo:** GitHub بيبني أندرويد لوحده. من صفحة Actions شغّل «Android test app» لنسخة التجربة، أو «Android store bundle» لنسخة المتجر واكتب عنوان موقعك. نسخة المتجر بتطلع من غير توقيع، فنزّلها ووقّعها على جهازك من `mobile-app`: `npm run sign:android -- المسار.aab` (محتاج `JAVA_HOME` و `KEYSTORE_PROPERTIES`). مفتاح التوقيع وكلمة سره في `D:\belmarra-release`، ومش مرفوعين. احتفظ بنسخة منهم في مكان آمن. ملفات التجربة على https://github.com/Eslamraafat1/Shopping/releases/tag/android-test. قبل كل رفع جديد على المتجر زوّد `android.versionCode` في `app.config.ts`.

الأوامر كلها من فولدر `mobile-app`. محتاج: حساب Expo، حساب Apple Developer، حساب Google Play Console، مشروع Firebase.

1. غيّر `EXPO_PUBLIC_API_URL` و `EXPO_PUBLIC_SITE_URL` في `eas.json` لعنوانك.
2. `npx eas-cli login`
3. `npx eas-cli init`، وحط الرقم اللي يطلع في متغير `EAS_PROJECT_ID`.
4. لو هتبني بـ EAS: ضيف في Firebase تطبيق أندرويد بنفس `bundleId` اللي في `brand.ts`، ونزّل `google-services.json`، وحطه كمتغير ملف `GOOGLE_SERVICES_JSON` في EAS، وضيف مفتاح FCM V1.
5. نسخة تجربة لأندرويد: `npx eas-cli build -p android --profile preview`. هتطلعلك APK تنزّله على موبايلك.
6. جرّب على موبايل حقيقي: الكاميرا، والإشعارات، وتسليم بين موبايلين، ووضع الطيران، والتبديل بين العربي والإنجليزي.
7. صوّر الشاشات من جديد من الموبايل. الصور اللي في `store/graphics` متاخدة من نسخة المتصفح ببيانات تجريبية.
8. نسخة المتجر: `npx eas-cli build -p all --profile production`
9. الرفع: `npx eas-cli submit -p all --profile production`. أندرويد بيروح للاختبار الداخلي كمسودة.
10. نصوص App Store: `npx eas-cli metadata:push`. نصوص Google Play في `store/play.json`.
11. إجابات الخصوصية في `store/privacy-answers.md`، وملاحظات المراجعين في `store/review-notes.md`. المراجعين محتاجين سيرفر تجريبي بحسابات وكلمة سر غير المنشورة هنا.
12. عشان اللينكات تفتح التطبيق: حط `ANDROID_CERT_SHA256` (من Play Console، App integrity) و `IOS_TEAM_ID` في إعدادات الموقع.
13. بعد النشر، حط لينكات المتجرين في `brand.ts`، والأزرار هتظهر في صفحة التطبيق.

## 9. خطة إطلاق أول منطقة

الأرقام هنا نقطة بداية للتجربة، مش توقعات. عدّلها أول ما تشوف أرقامك.

**الخط:** المعادي، التحرير، الدقي. خط مترو واحد، حركة شغل وجامعات كل يوم، ومحلات كتير جنب المحطات.

| المرحلة | المدة | الناس | الشركات | النقط |
| --- | --- | --- | --- | --- |
| تجربة مقفولة | أسبوعين | 30 حد تعرفوهم وموثّقين | 3 | 3 محلات |
| فتح الخط | 6 أسابيع | 150 نشط | 15 | 6 محلات |
| خط تاني | بعد ما الأرقام تثبت | خط بيقطع الأول | | |

ابدأ بطرود مدفوعة وصغيرة بس. الكاش يدخل بعد أسبوعين من غير مشاكل، وبحد صغير.

**قيس كل أسبوع، من «الأرقام» و«نكبر فين؟»:**

- طرود لقت حد يشيلها، من كل اللي اتأكد: هدفك 85% أو أكتر.
- وصلت في ميعادها: 95% أو أكتر.
- بلاغات وأختام مش مطابقة: أقل من 1%، وكل واحد يتراجع بالاسم.
- كاش متأخر عن ميعاده: صفر.
- ناس شالت تاني بعد أول طرد: نصهم أو أكتر.
- شركات بعتت تاني خلال أسبوعين.
- الفاضل للمنصة بعد نصيب اللي شال والمحل ورسوم الدفع.

ماتفتحش خط تاني قبل ما الأربعة الأوائل يثبتوا 4 أسابيع ورا بعض. ولو الطرود مش لاقية حد، زوّد ناس على نفس الخط قبل ما تزوّد شركات.

## 10. المطلوب منك إنت

الحاجات دي محدش يعرفها غيرك، ومكتوبة في الموقع «يُستكمل».

**بيانات:** الكيان القانوني، السجل التجاري، الرقم الضريبي، العنوان المسجل، إيميل التواصل، التليفون وواتساب، حسابات السوشيال، الدومين.

`belmarra.com` محجوز لحد تاني. `belmarra.app` و `belmarra.net` ماكانش ليهم سجل يوم 25 ديسمبر 2026. ماتمش شراء أي حاجة. اعمل بحث علامة تجارية رسمي قبل ما تصرف على الاسم.

**قرارات محتاجة محامي:**

- الوضع القانوني للي بيشيل: متعاون ولا موظف، والضرايب.
- التصاريح اللازمة لنقل الطرود. الموقع مابيقولش إن معاك تصريح أو موافقة من المترو أو أي جهة.
- حدود المسؤولية والتأمين، وآخر ميعاد لتقديم المطالبة.
- القانون الحاكم والمحكمة، ومدة الإخطار بتغيير الشروط.
- إزاي وإمتى الكاش بيتسلّم.
- حدود البرفان والبطاريات، وقايمة الممنوعات كلها.
- مدة حفظ البيانات: دلوقتي 90 يوم لصور البطايق وأوراق الشركات، و 180 يوم لبيانات المستلم.
- بند «النسخة العربية هي المعتمدة»، وتسجيل حماية البيانات الشخصية.

الصفحات القانونية مسودة مكتوبة على قد اللي المنتج بيعمله فعلًا، ومش استشارة قانونية.

## 11. القياسات والفحوص

قياس يوم 28 ديسمبر 2026 على بناء الإنتاج، على جهاز التطوير، بإعدادات Lighthouse للموبايل. الرقم هو الوسيط لخمس مرات:

| الصفحة | الأداء | سهولة الوصول | أفضل الممارسات | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| الرئيسية | 98 | 100 | 100 | 100 | 2.19 ث | 0 | 96 مللي |
| البراندات | 99 | 100 | 100 | 100 | 1.22 ث | 0 | 122 مللي |
| الأسعار | 99 | 100 | 100 | 100 | 1.22 ث | 0 | 105 مللي |
| مقال | 99 | 100 | 100 | 100 | 1.44 ث | 0 | 132 مللي |

الأرقام دي للنسخة العربي، ومن سيرفر على نفس الجهاز. على الإنترنت هتفرق حسب الاستضافة، فقيس تاني بعد النشر.

- JavaScript أول تحميل: كل صفحات الموقع العام (114) تحت 200 كيلوبايت مضغوطة، والبناء بيقف لو صفحة عدّت الحد.
- مشاهد الرئيسية وقت النزول: حوالي 57 إطار في الثانية على الكمبيوتر ومقاس الموبايل، و37 لـ 44 لما نبطّأ المعالج 4 مرات.
- الموقع: 206 اختبار نجحوا، منهم 118 على قاعدة بيانات، ونفس الـ 118 نجحوا كمان على PostgreSQL 17 حقيقي.
- المتصفح: 23 رحلة نجحت، بالعربي والإنجليزي: من أول الشحنة لحد التحويل، والتسليم على مرحلتين، والمرتجع، والبلاغ اللي بيوقف الفلوس، وكل صفحات الموقع واللوحات (أخطاء، لينكات، عرض 360، وسهولة الوصول).
- التطبيق: 50 اختبار نجحوا، وفحص Expo من غير ملاحظات (20 من 20)، وتصدير أندرويد وآيفون نجح.
- التطبيق المبني على محاكي أندرويد 14 (على GitHub، بيتعاد بعد كل بناء): نسخة التجربة فتحت 10 من 10 من غير بيانات سابقة، والدخول وكل تابات الكمشوار والشركة ونقطة الاستلام اشتغلوا، والحساب بيفضل مفتوح بعد القفل، ورسالة «مفيش نت» بتظهر. نسخة المتجر فتحت 3 من 3، واشتغلت بحساب الكمشوار. الصور في ملفات `phone-check-*.zip` على صفحة نسخ التجربة.
- يوم محاكاة كامل: 48 طرد، والحسابات متوازنة في الآخر.

**اللي ما اتجربش هنا:**

- نسخة آيفون (IPA): ما اتبنتش لأنها محتاجة Mac أو حساب Expo و Apple.
- التطبيق على موبايل حقيقي: الكاميرا، الاهتزاز، الإشعارات، قارئ الشاشة، والسرعة.
- صورة Docker.
- أي دفع أو رسالة حقيقية.

تعيد الفحوص بنفسك من `website`: `npm run check` للكود والاختبارات، و`npm run build` وبعده `npm run e2e` للمتصفح (محتاج Chrome).

---

# Belmarra handover

## 1. What you have

| Folder | Contents |
| --- | --- |
| `website` | The public site in Arabic and English, the company, carrier, shop, commuter and admin portals, and the API |
| `mobile-app` | The Android and iPhone app, which uses the same API |

The product runs fully with no outside accounts: messages are printed on the server's screen and payment is a stand-in page. Connect the services in section 6 before a real launch.

## 2. Run it on your computer

You need Node.js 22 or newer.

```bash
cd website
npm ci
npm run setup
npm run dev
```

Open http://localhost:4310/en.

`setup` creates a database in the `.data` folder, fills it with demo data, and writes `.env.local` with a secret for the timed jobs. To let those jobs run by themselves (matching, reminders, notifications), open a second terminal:

```bash
cd website
npm run jobs
```

The app:

```bash
cd mobile-app
npm ci
npm run export:web
cd ../website
npx tsx ../mobile-app/scripts/local-server.mts
```

This opens the app in a browser at http://localhost:4320, with the same API and demo data. A real phone needs a development build from EAS; see section 8.

### Demo accounts

Password for all: `belmarra-demo-2026`

| Role | Email | Opens |
| --- | --- | --- |
| Admin | `admin@demo.belmarra.test` | `/en/admin` |
| Finance | `finance@demo.belmarra.test` | `/en/admin` |
| Support | `support@demo.belmarra.test` | `/en/admin` |
| Commuter | `commuter@demo.belmarra.test` | `/en/me` |
| Company | `company@demo.belmarra.test` | `/en/company` |
| Shipping company | `carrier@demo.belmarra.test` | `/en/carrier` |
| Partner shop | `point@demo.belmarra.test` | `/en/point` |

These accounts and their data are never added in production mode.

`npm run simulate` plays a whole day quickly on a database of its own. It does not touch your data.

## 3. Change the name, colours and contacts

All brand facts are in one file, `website/src/config/brand.ts`: name, tagline, domain, email, phone, WhatsApp, social accounts, legal entity and store links.

1. Edit the file. A value of `null` is missing: it shows as "to be completed" on legal pages or is hidden from the site.
2. Copy the change to the app: `cd website`, then `npm run contract:sync`.
3. If the name changed, redraw the share pictures: start the site, then `npm run og`.
4. Build the site again.
5. The name changes by itself on the site, in the portals, messages, legal pages and app. Three things are changed by hand: the store texts in `mobile-app/store.config.json` and `mobile-app/store/play.json`, the paragraph on the about page that explains the name, and Arabic lines that use the word «بالمرّة» in its everyday sense, such as «خد دي بالمرّة».

Colours are variables at the top of `website/src/app/globals.css`, with the app's copy in `mobile-app/src/config/tokens.ts`. A test checks that text stays readable on them; run `npm test` after any change.

The logo is in `website/src/components/brand` for the site and `mobile-app/src/ui/logo.tsx` for the app. After changing the second, run `npm run assets` inside `mobile-app`.

## 4. Change prices and content without a developer

In the admin portal:

- **Pricing:** price per size, extra kilometres, the shares of the commuter, shop and platform, and the plans.
- **Areas, lines and points:** add an area, a stop or a shop.
- **Trust policy:** what raises or lowers a level, and cash limits.
- **Work modes:** on the way, on demand and the rest.
- **Site studio:** the site itself in front of you. Click any sentence or picture and change it, change the colours and company details, or close a stop on the home page. Visitors see nothing until you press Publish, and every publish is kept as a version you can go back to. Long help articles, legal texts, drawings and calculated figures are not edited here.
- **Journal:** write, edit and publish articles, with a live preview.
- **Notice and line pages:** a notice at the top of the site, and the texts of the line pages in both languages.
- **Testimonials:** add a real one with its owner's consent and it shows on the Brands and Commuters pages. The site has none on purpose, and contains no invented reviews or figures.

A price is fixed when a shipment is created, so changing it does not affect earlier ones.

## 5. Deploy

### First: the required values

Every variable is explained in `website/.env.example`. Four are required in production:

| Variable | Where it comes from |
| --- | --- |
| `APP_URL` | The site's address, such as `https://your-domain.com`, with no slash at the end |
| `APP_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `CRON_SECRET` | The same command, a different value |
| `DATABASE_URL` | Your database provider (PostgreSQL 15 or newer) |

**Keep a safe copy of `APP_SECRET`.** If it is lost or changed, encrypted phone numbers and identity photos can no longer be read.

### Option A: Vercel with managed Postgres

**The current demo:** https://belmarra.vercel.app, on the free Vercel and Neon plans, with demo data. Every push to `main` on GitHub publishes it again. The demo password is public, so put no real data in it. Before launch, create a new database with `--no-demo` and remove the `NOINDEX` variable. Photo and document uploads do not work there until you add S3 storage.

1. Create a Postgres database with any provider and copy its connection string.
2. Create a private S3-compatible bucket (Cloudflare R2, for example) and set `STORAGE_DRIVER=s3` and the `S3_*` values. Vercel does not keep files on disk.
3. Put the code in a private repository, connect it to a Vercel project, and set Root Directory to `website`.
4. Add all the variables in the project settings.
5. Prepare the database once from your computer. Put the production `DATABASE_URL` in `website/.env.production.local`, then run:

   ```bash
   cd website
   node --env-file=.env.production.local node_modules/tsx/dist/cli.mjs scripts/setup.mts --no-demo
   ```

   Repeat this after any update that adds files to `drizzle`.
6. Deploy. The timed jobs (matching, notifications, invoices) are listed in `website/vercel.crons.json`. Some run every minute, which needs Vercel Pro. If you have it, use its `crons` in place of those in `vercel.json`. If not, let any scheduler call the same addresses with `Authorization: Bearer CRON_SECRET`. `vercel.json` holds only the daily jobs, which the free plan allows. Without the every-minute jobs, set `JOBS_AFTER_REQUESTS=1`: matching and notifications then run right after any activity on the site or app. With no activity at all, they wait for the next visitor.

### Option B: your own server with Docker

1. Install Docker on the server and copy the `website` folder to it.
2. Copy `.env.example` to `.env`, fill in the required values, leave `DATABASE_URL` out, and add `DB_PASSWORD` using letters and digits only.
3. Run:

   ```bash
   docker compose up -d --build
   ```

   This starts the database, prepares the tables, and runs the site and the timed jobs.
4. Put Caddy or Nginx with an HTTPS certificate in front of port 4310. Caddy passes addresses on by itself. With Nginx add `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`, so attempt limits are counted per visitor. With Cloudflare in front as well, set `TRUSTED_PROXIES=2`.

Docker is not installed on the machine this was built on, so the image itself has not been tried. Try it on a test server first.

### The first administrator

Sign up on the site as anyone would. Then, in the `website` folder and with the same `DATABASE_URL`:

```bash
npm run staff -- you@your-domain.com admin
```

With Docker: `docker compose run --rm setup npm run staff -- you@your-domain.com admin`

After that, give roles to others under "Users and roles".

### Backups

- **Database:** a copy every day, kept for 30 days. With Docker: `docker compose exec db pg_dump -U belmarra belmarra > backup.sql`.
- **Files:** the S3 bucket, or the `files` volume in Docker.
- **`APP_SECRET`:** kept apart from both.
- Restore a copy once a month to prove that it works.

## 6. Outside services

In production, any service still set to its trial mode refuses to run instead of doing the wrong thing.

| Service | What it does | Setting |
| --- | --- | --- |
| Paymob | Payment in Egypt | `PAYMENT_DRIVER=paymob` and `PAYMOB_*` |
| Tap | Payment in the Gulf | `PAYMENT_DRIVER=tap` and `TAP_SECRET_KEY` |
| Twilio | Sign-in codes, and calls that hide both numbers | `SMS_DRIVER=twilio`, `CALL_DRIVER=twilio`, `TWILIO_*` |
| WhatsApp Cloud API | The tracking link for recipients | `WHATSAPP_DRIVER=cloud` and `WHATSAPP_*` |
| Resend | Links for a new password | `EMAIL_DRIVER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` |
| Firebase | Android notifications without an Expo account | `PUSH_DRIVER=firebase` and `FIREBASE_SERVICE_ACCOUNT` |
| Expo | iPhone notifications, or both when you build with EAS | `PUSH_DRIVER=expo` |
| S3 | Private photos and files | `STORAGE_DRIVER=s3` and `S3_*` |

**Payment notification addresses:** `https://your-domain.com/api/hooks/payments/paymob` or `/tap`.

**Android notifications with Firebase (free):**

**The easy way, on Windows:** double-click `Firebase.cmd` in the project folder. It opens a Google page for you to sign in, creates the project and both apps, then opens the key page: press Generate new private key. It does the rest, leaving only step 7. If it stops half way, run it again and it carries on.

**By hand:**

1. Open https://console.firebase.google.com with a Google account and create a project. Google Analytics is not needed.
2. In Project settings, General, add two Android apps: `app.belmarra.mobile` (store) and `app.belmarra.mobile.dev` (trial).
3. Download `google-services.json` after adding both, so that it contains both.
4. In Service accounts press Generate new private key. That file is a secret: send it to nobody and keep it off GitHub.
5. Put both files in a folder outside the project, such as `D:\belmarra-release\firebase`.
6. In `website`: `npm run firebase -- D:\belmarra-release\firebase` checks the files and asks Google. Add `--apply` to set Vercel and put the app's file in place.
7. Push to GitHub. The site deploys and the app is rebuilt with notifications. Install the new build and allow notifications.

This has been tested against a stand-in only. The first real notification comes after these steps.

**WhatsApp template:** Meta must approve one named `order_confirmed`, category Utility, in both languages (`ar` and `en`). The text is in the Arabic section 6 above.

**Not yet tried against the live services,** because there are no accounts: Paymob's base address, all of Tap's statuses, the Resend and Twilio request formats, Shopify's order format, and the image providers. All were tested against stand-ins. Try each with its own test keys before any real transaction.

**Payouts to people are manual:** the finance screens show who is owed what, you transfer from your bank or wallet, and you record the reference.

## 7. Before opening to the public

- [ ] Demo passwords changed, or demo data never installed
- [ ] HTTPS works and `APP_URL` is the same address
- [ ] Someone in support reviews company papers: admin portal, "Companies", open the company, check its commercial register or owner's ID, then "Verify". A company that uploaded nothing cannot be verified
- [ ] Timed jobs answer: admin portal, "Settings"
- [ ] A test payment, a message and a notification all arrived
- [ ] A backup was restored successfully
- [ ] A lawyer reviewed the legal pages (section 10)

## 8. Submit the app to the stores

**Without an Expo account:** GitHub builds Android by itself. On the Actions page run "Android test app" for a trial, or "Android store bundle" for Google Play and type your site address. The store bundle comes out unsigned, so download it and sign it on your computer from `mobile-app`: `npm run sign:android -- path.aab` (needs `JAVA_HOME` and `KEYSTORE_PROPERTIES`). The upload key and its password are in `D:\belmarra-release` and were never uploaded. Keep a safe copy of both. Trial files are at https://github.com/Eslamraafat1/Shopping/releases/tag/android-test. Before each new store upload, raise `android.versionCode` in `app.config.ts`.

Run every command in `mobile-app`. You need an Expo account, an Apple Developer account, a Google Play Console account and a Firebase project.

1. In `eas.json`, change `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SITE_URL` to your address.
2. `npx eas-cli login`
3. `npx eas-cli init`, then put the id it gives in the `EAS_PROJECT_ID` variable.
4. If you build with EAS: in Firebase add an Android app with the `bundleId` from `brand.ts`, download `google-services.json`, add it to EAS as the file variable `GOOGLE_SERVICES_JSON`, and add the FCM V1 key.
5. Android test build: `npx eas-cli build -p android --profile preview`. It gives an APK to install on your phone.
6. Test on real phones: camera, notifications, a handover between two phones, airplane mode, and switching between Arabic and English.
7. Take the store pictures again on a phone. Those in `store/graphics` come from the browser build with demo data.
8. Store build: `npx eas-cli build -p all --profile production`
9. Submit: `npx eas-cli submit -p all --profile production`. Android goes to internal testing as a draft.
10. App Store texts: `npx eas-cli metadata:push`. Google Play texts are in `store/play.json`.
11. Privacy answers are in `store/privacy-answers.md` and reviewer notes in `store/review-notes.md`. Reviewers need a test server with accounts whose password is not the one published here.
12. To make links open the app, set `ANDROID_CERT_SHA256` (Play Console, App integrity) and `IOS_TEAM_ID` on the website.
13. After release, put both store links in `brand.ts` and the buttons appear on the app page.

## 9. Launch plan for the first area

These numbers are a starting point for a trial, not forecasts. Change them as soon as you have your own.

**The line:** Maadi, Tahrir, Dokki. One metro line, daily work and university travel, and many shops near the stations.

| Stage | Length | Commuters | Companies | Points |
| --- | --- | --- | --- | --- |
| Closed trial | 2 weeks | 30 verified people you know | 3 | 3 shops |
| Open the line | 6 weeks | 150 active | 15 | 6 shops |
| Second line | When the numbers hold | A line that crosses the first | | |

Start with small prepaid parcels only. Add cash after two weeks without problems, with a low limit.

**Measure every week, under "Analytics" and "Demand and supply":**

- Confirmed parcels that found someone: aim for 85% or more.
- Arrived on time: 95% or more.
- Reports and seals that did not match: under 1%, each one reviewed by name.
- Cash past its deadline: none.
- People who carried again after their first parcel: half or more.
- Companies that sent again within two weeks.
- What the platform keeps after the commuter, the shop and payment fees.

Do not open a second line until the first four hold for four weeks in a row. If parcels are not finding anyone, add people on the same line before adding companies.

## 10. What only you can supply

These facts are marked "to be completed" on the site.

**Facts:** legal entity, commercial register, tax number, registered address, contact email, phone and WhatsApp, social accounts, domain.

`belmarra.com` belongs to someone else. `belmarra.app` and `belmarra.net` had no record on 25 December 2026. Nothing was bought. Get a formal trademark search before spending on the name.

**Decisions that need a lawyer:**

- The legal status of commuters (contractor or employee) and tax.
- Permits for carrying parcels. The site does not claim a permit, or approval from the metro or any authority.
- Limits of liability, insurance, and the deadline for claims.
- Governing law and court, and the notice period for changed terms.
- How and when cash is handed in.
- Limits for perfume and batteries, and the whole prohibited list.
- How long data is kept: now 90 days for identity photos and company papers and 180 days for recipient details.
- The clause that the Arabic version prevails, and personal data registration.

The legal pages are drafts written to match what the product really does. They are not legal advice.

## 11. Measurements and checks

Measured on 28 December 2026 on a production build, on the development computer, with Lighthouse's mobile settings. Each figure is the median of five runs:

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Home | 98 | 100 | 100 | 100 | 2.19 s | 0 | 96 ms |
| Brands | 99 | 100 | 100 | 100 | 1.22 s | 0 | 122 ms |
| Pricing | 99 | 100 | 100 | 100 | 1.22 s | 0 | 105 ms |
| An article | 99 | 100 | 100 | 100 | 1.44 s | 0 | 132 ms |

These are the Arabic pages, from a server on the same computer. Hosting will change them, so measure again after you deploy.

- First-load JavaScript: all 114 public pages are under 200 KB compressed, and the build stops if one passes that.
- Home scenes while scrolling: about 57 frames a second at desktop and phone size, and 37 to 44 with the processor slowed four times.
- Website: 206 tests passed. 118 of them use a database, and the same 118 also passed on a real PostgreSQL 17.
- Browser: 23 journeys passed, in Arabic and English: from shipment to payout, a two-stage relay, a return, a report that holds the money, and every public and portal page (errors, links, 360 px width and accessibility).
- App: 50 tests passed, Expo's own check has no remarks (20 of 20), and the Android and iPhone exports succeeded.
- The built app on an Android 14 emulator (on GitHub, repeated after every build): the trial build opened 10 times out of 10 with no earlier data. Sign-in and every tab worked for the commuter, the company and the pickup point, the account stayed signed in after closing, and the "no signal" message appeared. The store build opened 3 times out of 3 and worked with the commuter account. The pictures are in the `phone-check-*.zip` files on the trial release page.
- One full simulated day: 48 parcels, with the books balanced at the end.

**Not tried here:**

- The iPhone build (IPA): not made; it needs a Mac or Expo and Apple accounts.
- The app on a real phone: camera, vibration, notifications, screen reader and speed.
- The Docker image.
- Any real payment or message.

To repeat the checks, in `website`: `npm run check` for code and tests, then `npm run build` and `npm run e2e` for the browser (needs Chrome).
