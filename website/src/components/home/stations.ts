export const stations = [
  ['crowd', 'الزحمة', 'The crowd'], ['signal', 'الإشارة', 'The signal'], ['bag', 'الشنطة', 'The bag'], ['tunnel', 'النفق', 'The tunnel'], ['trip', 'مشوارك', 'Your trip'],
  ['tickets', 'التذاكر', 'The tickets'], ['carriages', 'العربيات', 'The carriages'], ['name', 'اسمك عليها', 'Your name on it'], ['race', 'من الظهر للمغرب', 'Noon to evening'], ['escalator', 'السلم', 'The escalator'],
  ['junction', 'التحويلة', 'The junction'], ['seal', 'الختم', 'The seal'], ['weave', 'النسيج', 'The weave'], ['fare', 'الأجرة', 'Pass it forward'], ['last', 'آخر محطة', 'The last stop'],
] as const;
export type StationId = (typeof stations)[number][0];
/** What the trip feels like at each point of the line. */
export const moods = [
  [0, 'لسه نازل من البيت', 'Just left home'], [6, 'مستني على الرصيف', 'Waiting on the platform'], [14, 'ركبت. واقف طبعًا', 'On board. Standing, of course'], [24, 'حد بيبص في موبايلك', "Someone's reading your phone"], [35, 'لقيت مكان تقعد', 'You found a seat'], [46, 'غفوة صغيرة', 'A short nap'],
  [56, 'صحيت على اسم محطتك', 'Woke up at your stop. Almost'], [64, 'عدّيت الأجرة لقدام', 'Passed the fare forward'], [70, 'فاضل محطتين', 'Two stops to go'], [80, 'بتقرّب من الباب', 'Moving towards the door'], [90, 'نازل يا أسطى', 'Next stop, please'], [100, 'وصلت', 'You have arrived'],
] as const;
