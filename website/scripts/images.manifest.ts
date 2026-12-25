/** Every picture on the site and in the stores: what it shows, how big it is, and what a screen reader says. */
export interface Picture {
  name: string;
  /** Scene in the studio. The same name unless a picture is a second crop of one scene. */
  scene?: string;
  group: 'hero' | 'people' | 'industry' | 'step' | 'line' | 'article' | 'app' | 'world';
  size?: [number, number];
  passes?: number;
  prompt: string;
  alt: { ar: string; en: string };
}
export const STYLE = 'Handmade clay miniature of everyday Egyptian commuting: glazed station tiles, enamel and cardboard, crisp low morning side light, aubergine shadows, accents of mango, sky blue and pistachio, close human camera, shallow depth of field. No text, no letters, no logos, no flags, no real brands or operator liveries.';
const p = (group: Picture['group'], name: string, prompt: string, ar: string, en: string, more: Partial<Picture> = {}): Picture => ({ name, group, prompt, alt: { ar, en }, ...more });
const crowdAr = 'ناس كتير ماشية على خطوط ملونة في أرضية محطة، وشوية منهم شايلين طرود', crowdEn = 'A crowd walking along coloured lines on a station floor, a few of them carrying parcels';

export const pictures: Picture[] = [
  p('hero', 'hero-day', 'A crowd of about a hundred commuters seen from above, streaming along thick coloured lines inlaid in a pale tiled station floor; one in five carries a small parcel.', crowdAr, crowdEn, { size: [2200, 1375], passes: 48 }),
  p('hero', 'hero-night', 'The same station crowd from above at night, underground, plum floor and warm lamps.', crowdAr, crowdEn, { size: [2200, 1375], passes: 48 }),
  p('hero', 'hero-day-tall', 'The station crowd from above, portrait crop.', crowdAr, crowdEn, { scene: 'hero-day', size: [1080, 1920], passes: 48 }),
  p('hero', 'hero-night-tall', 'The station crowd from above at night, portrait crop.', crowdAr, crowdEn, { scene: 'hero-night', size: [1080, 1920], passes: 48 }),

  p('people', 'student', 'A curly-haired student in a pistachio jumper holds a hanging strap in a train carriage and reads his phone; two passengers sit behind.', 'طالب واقف في عربية المترو ماسك الشدّاد وبيبص في موبايله', 'A student holding a strap in a metro carriage and looking at a phone'),
  p('people', 'employee', 'An office worker in glasses and a navy waistcoat walks through a tiled station with a small parcel in one hand.', 'موظف بنضارة ماشي في المحطة وفي إيده طرد صغير', 'An office worker crossing the station with a small parcel in hand'),
  p('people', 'morning-ride', 'A woman in a rose headscarf walks towards a white microbus with a small parcel and a tote bag, old apartment blocks behind.', 'بنت بحجاب وردي ماشية جنب ميكروباص وشايلة طرد صغير وشنطتها', 'A woman in a rose headscarf beside a microbus, carrying a small parcel and her bag'),
  p('people', 'free-hours', 'A young person sits on a sky-blue bench under trees reading a phone, two parcels beside them.', 'شخص قاعد على بنش تحت الشجر بيبص في موبايله وجنبه طردين', 'Someone on a bench under trees checking a phone, two parcels beside them'),
  p('people', 'shop-owner', 'A small-shop owner in an apron packs a parcel on a wooden table, clothes on a rail and shelves of parcels behind.', 'صاحبة محل بتقفل طرد على ترابيزة ووراها هدوم متعلقة ورفوف طرود', 'A shop owner packing a parcel at a table, clothes and shelves behind her'),
  p('people', 'warehouse', 'A long warehouse aisle with parcel shelves on both sides; a worker in a blue cap carries two boxes towards us.', 'ممر مخزن طويل فيه رفوف طرود وعامل شايل صندوقين', 'A long warehouse aisle of parcels and a worker carrying two boxes'),
  p('people', 'courier', 'A courier in a pistachio waistcoat beside a pistachio van hands a parcel to the first of three waiting commuters.', 'مندوب شركة شحن جنب عربيته بيسلّم طرد لأول واحدة في صف ناس', 'A courier beside a van handing a parcel to the first in a short line of people'),
  p('people', 'handover', 'Two people pass a parcel to each other in front of a tiled station wall.', 'اتنين بيسلّموا طرد لبعض قدام حيطة المحطة', 'Two people passing a parcel to each other in a station'),
  p('people', 'partner-shop', 'A neighbourhood kiosk with an aubergine striped awning; the shopkeeper rests a parcel on the blue counter.', 'صاحب محل واقف ورا الكاونتر وقدامه طرد ووراه رفوف', 'A shopkeeper behind a counter with a parcel, shelves behind'),
  p('people', 'shop-window', 'A shop window with clothes, shoes, a crocheted bag and perfume; three people walk past.', 'فاترينة محل فيها هدوم وجزم وشنط وناس ماشية قدامها', 'A shop window of clothes, shoes and bags with people walking past'),

  p('industry', 'fashion', 'Folded clothes, two blouses on hangers, a sealed parcel and a pistachio pouch on a counter.', 'هدوم مطبقة وبلوزتين على شماعات جنب طرد مقفول', 'Folded clothes and two blouses beside a sealed parcel'),
  p('industry', 'shoes', 'A pair of sky-blue trainers beside a shoebox with a parcel on top.', 'جوز كوتشي أزرق جنب علبة جزم وفوقها طرد', 'Blue trainers beside a shoebox with a parcel on top'),
  p('industry', 'beauty', 'Two glass perfume bottles, cream jars and a lipstick beside a parcel.', 'إزازتين برفان وعلب كريم وروج جنب طرد', 'Perfume bottles, cream jars and a lipstick beside a parcel'),
  p('industry', 'accessories', 'A necklace on an aubergine velvet bust and two pairs of earrings on cards beside a small parcel.', 'سلسلة على ستاند قطيفة وحلقان على كروت جنب طرد صغير', 'A necklace on a velvet stand and earrings on cards beside a small parcel'),
  p('industry', 'books', 'Three cloth-bound books, a wrapped gift with a bow and a parcel.', 'تلات كتب وهدية بفيونكة جنب طرد', 'Three books and a wrapped gift beside a parcel'),
  p('industry', 'handmade', 'A crocheted pistachio bag, balls of yarn and ceramic cups beside a parcel.', 'شنطة كروشيه وكور خيط وفناجين فخار جنب طرد', 'A crocheted bag, balls of yarn and ceramic cups beside a parcel'),
  p('industry', 'electronics', 'Headphones, a phone, a charger with a coiled cable and two metal gears beside a parcel.', 'سماعة وموبايل وشاحن وتروس قطع غيار جنب طرد', 'Headphones, a phone, a charger and spare gears beside a parcel'),
  p('industry', 'documents', 'A stack of papers, a rubber stamp, two rolled prints and a sealed card envelope.', 'ورق وختم ولفتين مطبوعات جنب ظرف كرتون مقفول', 'Papers, a stamp and rolled prints beside a sealed card envelope'),

  p('step', 'step-order', 'A phone showing a simple line with stops, beside a shoe, a blouse and a cream jar.', 'موبايل عليه خط ومحطات وجنبه منتجات مستنية تتشحن', 'A phone showing a route line beside products waiting to ship'),
  p('step', 'step-match', 'Two coloured lines cross on a tiled floor; a parcel waits at the crossing while people walk the lines.', 'خطين بيتقاطعوا وعند التقاطع طرد مستني حد معدّي', 'Two lines crossing, a parcel waiting where they meet as people pass'),
  p('step', 'step-seal', 'A parcel sealed with a mango strip and an aubergine seal, tape and spare seals beside it.', 'طرد مقفول بشريط وختم وجنبه بكرة شريط وأختام', 'A parcel closed with tape and a round seal, spare seals beside it'),
  p('step', 'step-carry', 'Seen from behind, a commuter holds a strap in a train with a parcel sitting on the backpack.', 'راكب ماسك الشدّاد وعلى شنطة ضهره طرد صغير', 'A passenger holding a strap with a small parcel on their backpack'),
  p('step', 'step-handover', 'Close view of two people with both hands on one parcel.', 'إيدين اتنين على نفس الطرد لحظة التسليم', 'Two people with their hands on the same parcel at the handover'),
  p('step', 'step-settle', 'Stacks of coins, two notes and two paper tickets on a counter.', 'عملات وورق فلوس وتذكرتين على كاونتر', 'Coins, notes and two paper tickets on a counter'),

  p('line', 'line-metro', 'Passengers seen from behind wait at the yellow edge as a white metro train stands at the platform.', 'ناس واقفة على رصيف المترو والقطر واقف', 'People on a metro platform with a train standing'),
  p('line', 'line-microbus', 'A white microbus with a mango stripe on a city street, a man waving it down.', 'ميكروباص أبيض بخط أصفر في شارع وناس مستنياه', 'A white microbus with a mango stripe and people waiting for it'),
  p('line', 'line-bus', 'A sky-blue bus arrives at a stop with a line sign, two people waiting.', 'أتوبيس أزرق عند محطة واتنين مستنيينه', 'A blue bus at a stop with two people waiting'),
  p('line', 'line-train', 'A white train with a pistachio stripe passes fields and trees; a passenger waits on a small platform.', 'قطر ضواحي معدّي جنب الشجر وراكب على الرصيف', 'A suburban train passing trees while a passenger waits'),
  p('line', 'point-meeting', 'A woman stands on a round marker inlaid in a square, a line sign beside her and a parcel at her feet.', 'نقطة مقابلة في ميدان، واقفة عليها واحدة وجنبها طرد', 'A meeting point in a public square, a woman waiting beside a parcel'),
  p('line', 'point-shelf', 'Shelves of labelled parcels behind a counter with one parcel and a mango ticket.', 'رفوف طرود في محل شريك وعلى الكاونتر طرد وتذكرة', 'Parcel shelves in a partner shop, a parcel and a ticket on the counter'),

  p('article', 'read-packing', 'An open box with crumpled paper around a blue cup, tape beside it.', 'علبة مفتوحة فيها مج وحواليه ورق حماية', 'An open box with a cup cushioned in paper'),
  p('article', 'read-same-day', 'A commuter with a parcel walks past a big station clock in evening light, a line leading to the clock.', 'واحد شايل طرد ماشي قدام ساعة المحطة وقت المغرب', 'Someone carrying a parcel past a station clock in evening light'),
  p('article', 'read-cash', 'A blue cash box beside stacks of coins and notes.', 'علبة فلوس زرقا وجنبها عملات وورق', 'A blue cash box beside coins and notes'),
  p('article', 'read-first-parcel', 'A young man in a blue cap comes through a turnstile holding his first small parcel.', 'شاب بكاب أزرق معدّي من بوابة التذاكر وفي إيده طرد', 'A young man in a blue cap coming through a turnstile with a parcel'),
  p('article', 'read-network', 'From a small shop four blue lines branch out; four people walk along them, each with a parcel.', 'محل صغير طالع منه أربع خطوط وعلى كل خط حد شايل طرد', 'A small shop with four lines leading out, someone carrying a parcel on each'),
  p('article', 'read-season', 'A mountain of parcels in a station; one person scratches his head, another carries a parcel away.', 'كوم طرود عالي في موسم زحمة وواحد محتار قدامه', 'A tall pile of parcels in rush season and someone wondering where to start'),
  p('article', 'read-missed', 'A person sits on a platform bench beside a parcel under a clock at twenty past eight.', 'واحد قاعد على بنش المحطة جنب طرد ومستني', 'Someone waiting on a station bench beside a parcel'),
  p('article', 'read-safe', 'Two people hand over a parcel in a lit public square at dusk, others walking nearby.', 'تسليم طرد في ميدان منوّر وقت الغروب وحواليهم ناس', 'A parcel handover in a lit public square at dusk'),

  p('app', 'app-phone', 'A hand holds up a phone showing a line with stops inside a train carriage.', 'إيد ماسكة موبايل عليه خط ومحطات جوه العربية', 'A hand holding a phone with a route line inside a carriage', { size: [1400, 1400] }),
  p('app', 'app-feature', 'People walk along an aubergine line into a giant phone standing in a station.', 'ناس ماشية على خط داخل على موبايل كبير في المحطة', 'People walking along a line towards a giant phone in a station', { size: [2048, 1000] }),
  p('app', 'app-straps', 'Four phones hang from coloured straps in a train carriage.', 'أربع موبايلات متعلقين من شدّادات العربية', 'Four phones hanging from carriage straps'),

  p('world', 'city-morning', 'A Cairo-like street in the morning: old apartment blocks with laundry, a microbus, a bus and people walking to work.', 'شارع الصبح: عمارات وغسيل وميكروباص وأتوبيس وناس رايحة شغلها', 'A morning street with apartment blocks, laundry, a microbus, a bus and people heading to work'),
  p('world', 'last-stop', 'A student has dozed off on a train at night, a parcel on the seat beside him.', 'راكب نام في العربية بالليل وجنبه طرد', 'A passenger who dozed off in a night train beside a parcel'),
  p('world', 'fare-bus', 'Inside a microbus seen from the back seat: four rows of passengers from behind, the driver at the wheel, coloured beads over the windscreen, a sunny street ahead.', 'جوه الميكروباص من الكنبة اللي ورا: صفوف ركاب من ضهرهم والسواق قدام', 'Inside a microbus from the back seat, rows of passengers from behind and the driver ahead', { size: [2000, 1200] }),
  p('world', 'turnstile', 'Four turnstiles with coloured tops; a woman passes through with a ticket.', 'بوابات تذاكر ملونة وواحدة معدّية منها', 'Coloured turnstiles with a woman passing through'),
  p('world', 'help-window', 'A smiling clerk in a plum headscarf waves from a wooden ticket window.', 'موظفة مبتسمة بتسلّم من شباك الاستعلامات', 'A smiling clerk waving from an enquiry window'),
];
