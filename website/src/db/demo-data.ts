/** Demo network for Greater Cairo. Coordinates are approximate and mark areas, not verified pickup spots. */
export const demoAreas = [
  ['shubra', 'شبرا', 'Shubra', 30.1041, 31.2453], ['ramses', 'رمسيس', 'Ramses', 30.0618, 31.2466], ['downtown', 'وسط البلد', 'Downtown', 30.0444, 31.2357],
  ['dokki', 'الدقي', 'Dokki', 30.0385, 31.2122], ['giza', 'الجيزة', 'Giza', 30.0107, 31.2071], ['maadi', 'المعادي', 'Maadi', 29.9602, 31.2577],
  ['helwan', 'حلوان', 'Helwan', 29.849, 31.3342], ['abbassia', 'العباسية', 'Abbassia', 30.0721, 31.2834], ['heliopolis', 'مصر الجديدة', 'Heliopolis', 30.0917, 31.3262],
  ['nasr-city', 'مدينة نصر', 'Nasr City', 30.0603, 31.3373], ['new-cairo', 'القاهرة الجديدة', 'New Cairo', 30.0283, 31.4705], ['october', 'السادس من أكتوبر', '6th of October', 29.9737, 30.9444],
] as const;
export type AreaSlug = (typeof demoAreas)[number][0];

export const demoLines: { slug: string; ar: string; en: string; mode: 'metro' | 'microbus' | 'bus'; color: 'aubergine' | 'mango' | 'sky' | 'pistachio'; stops: [AreaSlug, number][] }[] = [
  { slug: 'shubra-helwan', ar: 'شبرا – حلوان', en: 'Shubra – Helwan', mode: 'metro', color: 'aubergine', stops: [['shubra', 0], ['ramses', 14], ['downtown', 19], ['maadi', 38], ['helwan', 62]] },
  { slug: 'shubra-giza', ar: 'شبرا – الجيزة', en: 'Shubra – Giza', mode: 'metro', color: 'mango', stops: [['shubra', 0], ['ramses', 14], ['downtown', 19], ['dokki', 26], ['giza', 34]] },
  { slug: 'downtown-heliopolis', ar: 'وسط البلد – مصر الجديدة', en: 'Downtown – Heliopolis', mode: 'metro', color: 'sky', stops: [['downtown', 0], ['abbassia', 14], ['heliopolis', 27]] },
  { slug: 'ramses-new-cairo', ar: 'رمسيس – القاهرة الجديدة', en: 'Ramses – New Cairo', mode: 'microbus', color: 'pistachio', stops: [['ramses', 0], ['abbassia', 15], ['nasr-city', 32], ['new-cairo', 65]] },
  { slug: 'giza-october', ar: 'الجيزة – أكتوبر', en: 'Giza – 6th of October', mode: 'bus', color: 'sky', stops: [['giza', 0], ['october', 55]] },
];

export const demoBrands = [
  ['layla-wear', 'ليلى وير (تجريبي)', 'fashion', 'downtown', '#C2417C'], ['khatwa', 'خطوة (تجريبي)', 'shoes_bags', 'nasr-city', '#B4571E'], ['reeha', 'ريحة (تجريبي)', 'beauty', 'dokki', '#6E4BB3'],
  ['halaq', 'حَلَق (تجريبي)', 'accessories', 'maadi', '#9A6B00'], ['waraqa', 'ورقة (تجريبي)', 'books_gifts', 'downtown', '#1F6F8B'], ['eidein', 'إيدين (تجريبي)', 'handmade', 'heliopolis', '#A33B2E'],
  ['qitaa', 'قطعة (تجريبي)', 'electronics', 'ramses', '#2F4B8F'], ['tabaa', 'طبعة (تجريبي)', 'documents', 'giza', '#2E6B45'],
] as const;

export const demoItems: Record<string, [string, 'S' | 'M' | 'L', number, number]> = {
  fashion: ['بلوزة قطن', 'M', 450, 65_000], shoes_bags: ['حذاء رياضي', 'M', 1100, 120_000], beauty: ['زجاجة عطر ٥٠ مل', 'S', 350, 90_000], accessories: ['طقم إكسسوار', 'S', 120, 40_000],
  books_gifts: ['كتابين', 'S', 700, 35_000], handmade: ['شنطة كروشيه', 'M', 400, 55_000], electronics: ['سماعة رأس', 'S', 300, 95_000], documents: ['ملف مطبوع', 'S', 500, 15_000],
};
export const demoNames = ['أحمد', 'منى', 'كريم', 'سارة', 'يوسف', 'هدى', 'عمر', 'نور', 'مصطفى', 'دينا', 'علي', 'ريم', 'حسن', 'ياسمين', 'محمود', 'سلمى', 'طارق', 'آية', 'خالد', 'مريم', 'إسلام', 'ندى', 'بيتر', 'مارينا'];
export const demoPassword = 'belmarra-demo-2026';
export const demoAccounts = [
  ['admin', 'admin@demo.belmarra.test'], ['finance', 'finance@demo.belmarra.test'], ['support', 'support@demo.belmarra.test'],
  ['commuter', 'commuter@demo.belmarra.test'], ['company', 'company@demo.belmarra.test'], ['carrier', 'carrier@demo.belmarra.test'], ['point', 'point@demo.belmarra.test'],
] as const;
