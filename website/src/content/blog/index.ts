import type { Article } from '../types';

export const articles: Article[] = [
  {
    slug: 'safe-public-handovers',
    img: 'read-safe',
    date: '2026-12-24',
    minutes: 4,
    topic: 'everyone',
    ar: {
      title: 'تسلّم طرد في الشارع وإنت مطمّن',
      description: 'عادات صغيرة قبل التسليم وأثناءه، وجمل جاهزة للمواقف المحرجة، وتعمل إيه لو حصل خطر بجد.',
    },
    en: {
      title: 'Staying safe when you hand over a parcel in public',
      description: 'Small habits before and during a hand-over, sentences for awkward moments, and what to do in real danger.',
    },
    answer: {
      ar: 'اقف في النقطة العامة المكتوبة، واتأكد من الختم والكود قبل ما الطرد يسيب إيدك. ولو حاجة مقلقاك، سيب الطرد وامشي، ولو فيه خطر اتصل بالنجدة ١٢٢ بنفسك.',
      en: 'Stay at the public point on the ticket and check the seal and the code before the parcel leaves your hand. If something feels wrong, leave the parcel and go, and call the police on 122 yourself if there is danger.',
    },
    load: {
      ar: () => import('./safe-public-handovers.ar.mdx'),
      en: () => import('./safe-public-handovers.en.mdx'),
    },
  },
  {
    slug: 'missed-handovers',
    img: 'read-missed',
    date: '2026-12-21',
    minutes: 5,
    topic: 'brand',
    ar: {
      title: '«دقيقتين وأكون عندك»: التسليم اللي مابيتمّش بيكلّف كام؟',
      description: 'أربع أسباب للتسليم الفاشل، وحساب وقت كل واحد، والرسالة اللي بتمنع أغلب المشاوير الضايعة.',
    },
    en: {
      title: 'What a missed hand-over costs, and how to have fewer',
      description: 'The four reasons nobody turns up, what each miss takes in time, and the reminder that prevents wasted trips.',
    },
    answer: {
      ar: 'التسليم اللي مابيتمّش بيضيّع وقت تلاتة: اللي شايل، والبايع، والمستلم. أرخص علاج رسالة قبلها بيوم فيها النقطة والساعة والمبلغ وطريقة سهلة للاعتذار.',
      en: 'One miss takes time from the carrier, the seller and the buyer. The cheapest fix is a message the day before with the place, the time, the amount and an easy way to say no.',
    },
    load: {
      ar: () => import('./missed-handovers.ar.mdx'),
      en: () => import('./missed-handovers.en.mdx'),
    },
  },
  {
    slug: 'prepare-for-rush-season',
    img: 'read-season',
    date: '2026-12-18',
    minutes: 5,
    topic: 'carrier',
    ar: {
      title: 'الموسم بييجي كل سنة. جهّزله المرة دي',
      description: 'خطة تلات أسابيع لشركات الشحن: تعرف العجز فين، ومين يشيل الأول، وإزاي تقرا رقم الطاقة صح.',
    },
    en: {
      title: 'Getting a shipping company ready for the rush',
      description: 'A three-week plan: find the gap by area, decide who carries first, and read a capacity answer correctly.',
    },
    answer: {
      ar: 'ابدأ قبل الزحمة بتلات أسابيع بجدول العجز لكل منطقة، وبعدين حدد مين يشيل الأول. واطلب الطاقة مرتين: بدري عشان الاحتياج يتعرف، وفي أسبوعها عشان تشوف الرقم الحقيقي.',
      en: 'Start three weeks early with a table of the gap in each area, then decide who carries what. Ask for capacity twice: early to make the need known, and again in the week itself for a figure you can use.',
    },
    load: {
      ar: () => import('./prepare-for-rush-season.ar.mdx'),
      en: () => import('./prepare-for-rush-season.en.mdx'),
    },
  },
  {
    slug: 'build-your-own-delivery-network',
    img: 'read-network',
    date: '2026-12-15',
    minutes: 5,
    topic: 'brand',
    ar: {
      title: 'اعمل شبكة توصيل من ناس تعرفهم',
      description: 'إزاي تبدأ بخمسة من زباينك أو أصحابك، تتفقوا على إيه، وتحط إيه في القواعد من أول يوم.',
    },
    en: {
      title: 'Building a delivery network from people you know',
      description: 'How to start with five customers or friends, what to agree on, and which rules to set on day one.',
    },
    answer: {
      ar: 'ابدأ بخمسة ماشيين أصلًا على خطوط زباينك، مش بخمسين. ادعيهم بكود، وخلّي طرودك تتعرض عليهم الأول، وبعد وقت تحدده تتعرض على باقي الشبكة.',
      en: 'Begin with five people who already travel where your customers are, not fifty. Invite them with a code, offer them your parcels first, and open up to everyone else after a wait you choose.',
    },
    load: {
      ar: () => import('./build-your-own-delivery-network.ar.mdx'),
      en: () => import('./build-your-own-delivery-network.en.mdx'),
    },
  },
  {
    slug: 'first-parcel-minute-by-minute',
    img: 'read-first-parcel',
    date: '2026-12-11',
    minutes: 5,
    topic: 'commuter',
    ar: {
      title: 'أول طرد ليك، دقيقة بدقيقة',
      description: 'من أول العرض ما يظهر لحد ما المستلم يمشي: هتشوف إيه على الشاشة، وهتقول إيه، وإيه اللي بيلخبط.',
    },
    en: {
      title: 'Your first parcel, minute by minute',
      description: 'From the offer on your screen to the buyer walking away: what you see, what you say and what trips people up.',
    },
    answer: {
      ar: 'بتشوف العرض وتوافق، وتتأكد من رقم الختم والكود عند الاستلام، وتكمّل مشوارك، وتاخد كود المستلم قبل ما تسلّم. كل خطوة بتاخد لحظات لو الموبايل مشحون.',
      en: 'You accept an offer, check the seal and code at pickup, carry on with your trip, and take the buyer’s code before you hand over. Each step is short, provided your phone is charged.',
    },
    load: {
      ar: () => import('./first-parcel-minute-by-minute.ar.mdx'),
      en: () => import('./first-parcel-minute-by-minute.en.mdx'),
    },
  },
  {
    slug: 'cash-on-delivery-records',
    img: 'read-cash',
    date: '2026-12-08',
    minutes: 5,
    topic: 'brand',
    ar: {
      title: 'الدفع عند الاستلام من غير لخبطة',
      description: 'إزاي تسجّل كل جنيه كاش من إيد المستلم لحد محفظتك، وتعرف في أي لحظة الفلوس فين ومع مين.',
    },
    en: {
      title: 'Cash on delivery without the confusion',
      description: 'How to record cash from the buyer’s hand to your balance, and know at any moment who is holding it.',
    },
    answer: {
      ar: 'اكتب المبلغ بالظبط قبل الشحن، وافصل ثمن المنتج عن الشحن، وراجع الكاش اللي لسه مع الناس مرة في الأسبوع. الفلوس تبقى متاحة ليك بعد ما فريقنا يأكد استلامها.',
      en: 'Fix the exact amount before shipping, keep product money apart from shipping, and review outstanding cash once a week. The money becomes available to you after our team confirms it has arrived.',
    },
    load: {
      ar: () => import('./cash-on-delivery-records.ar.mdx'),
      en: () => import('./cash-on-delivery-records.en.mdx'),
    },
  },
  {
    slug: 'honest-same-day-delivery',
    img: 'read-same-day',
    date: '2026-12-05',
    minutes: 4,
    topic: 'brand',
    ar: {
      title: 'إمتى تكتب «يوصل النهارده» وإنت مرتاح',
      description: 'الوعد بنفس اليوم بيتحسب من المنطقة والساعة والناس الماشية فعلًا، مش من لون الزرار في المتجر.',
    },
    en: {
      title: 'When to promise same-day delivery',
      description: 'A same-day promise depends on the area, the hour and who is really travelling. Here is how to check first.',
    },
    answer: {
      ar: 'اكتب «يوصل النهارده» للمناطق اللي فيها ناس ماشية فعلًا دلوقتي، وقبل ساعة قفل واضحة. وفي أي حالة تانية، اكتب ميعاد تقدر عليه.',
      en: 'Promise same-day only for areas where people are travelling today, and only before a clear cut-off hour. In every other case, show a date you can keep.',
    },
    load: {
      ar: () => import('./honest-same-day-delivery.ar.mdx'),
      en: () => import('./honest-same-day-delivery.en.mdx'),
    },
  },
  {
    slug: 'pack-a-small-parcel',
    img: 'read-packing',
    date: '2026-12-01',
    minutes: 4,
    topic: 'everyone',
    ar: {
      title: 'غلّف طرد صغير يستحمل المشوار',
      description: 'اختار المقاس، واحشي الفراغ، وحط الختم في مكانه. تغليف يستحمل شنطة ضهر ومحطة زحمة.',
    },
    en: {
      title: 'How to pack a small parcel for a real commute',
      description: 'Choose the size, fill the gaps and place the seal properly, so it survives a backpack and a crowded station.',
    },
    answer: {
      ar: 'استعمل أصغر علبة مناسبة، واحشي الفراغ لحد ما مفيش حاجة تتحرك، وصوّر المحتوى قبل ما تقفل. الختم يعدّي على الفتحة نفسها، مش جنبها.',
      en: 'Use the smallest box that fits, fill it until nothing moves, and photograph the contents before closing it. The seal goes across the opening, not beside it.',
    },
    load: {
      ar: () => import('./pack-a-small-parcel.ar.mdx'),
      en: () => import('./pack-a-small-parcel.en.mdx'),
    },
  },
];
