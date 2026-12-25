import type { Locale } from '@/config/brand';
import { Pic } from '@/components/ui/pic';
import person from '@/images/cut-walk-h';
import { num } from '@/lib/format';
import { tFor } from '@/lib/pair';

/** Five gates in a row and one person walking through them. The row slides, the arm turns as each gate is passed. */
export function Gates({ l }: { l: Locale }) {
  const t = tFor(l), gates: [string, string, string][] = [
    [t('مين إنت؟', 'Who are you?'), t('بطاقة سارية وصورة، وبني آدم بيراجعهم. تحت ١٨ سنة الباب مابيفتحش.', 'A valid ID and a photo, reviewed by a person. Under 18, this gate stays shut.'), '#ffa91f'],
    [t('تشيل لحد كام؟', 'How much may you carry?'), t('كل مستوى له أعلى قيمة وعدد وكاش. الجديد بيبدأ بطرد واحد من غير تحصيل.', 'Each level caps value, number and cash. New people start with one parcel and no cash.'), '#1fa9d6'],
    [t('جواه إيه؟', 'What is inside?'), t('الشركة بتصوّر المحتوى وتكتب وصفه، وبتقفله بختم مرقّم قدام الكاميرا.', 'The company photographs and describes the contents, then closes them with a numbered seal.'), '#a4cf3f'],
    [t('هو نفس الختم؟', 'Is it the same seal?'), t('كل مرة الطرد بيغيّر إيد، الرقم بيتراجع. مش مطابق؟ التسليم بيقف.', 'Every time the parcel changes hands the number is checked. No match, no hand-over.'), '#f0a4d3'],
    [t('إنت صاحبه؟', 'Is it yours?'), t('كود عند المستلم بس. الكود يعني «استلمت وسليم»، ومن غيره الطرد لسه مش بتاع حد.', 'A code only the recipient has. Saying it means “received, intact”. Without it, nobody has received anything.'), '#ffa91f'],
  ];
  return (
    <div className="stage flex flex-col">
      <div className="gates relative min-h-0 flex-1 calm:min-h-0">
        <ol className="gates-row flex h-full gap-0 calm:grid calm:gap-8 calm:px-4 calm:py-14 md:calm:grid-cols-2 md:calm:px-10">{gates.map(([a, b, c], i) => (
          <li key={a} className="gates-one relative flex shrink-0 flex-col justify-between live:w-[100vw] md:live:w-[62vw]" style={{ '--k': i } as React.CSSProperties}>
            <div className="mx-4 mt-5 border-[8px] border-[#2b0f25] p-5 text-[#2b0f25] md:mx-8 md:mt-8 md:p-8" style={{ background: c }}><span className="font-display text-2xl font-bold">{t(`بوابة ${num(i + 1, l)}`, `Gate ${i + 1}`)}</span><h3 className="font-display text-[clamp(2.3rem,5.4vw,5.6rem)] font-extrabold leading-[1.25]">{a}</h3><p className="mt-2 max-w-2xl text-lg leading-relaxed md:text-2xl">{b}</p></div>
            <div aria-hidden className="relative mx-auto h-[34svh] w-56 calm:hidden md:w-72"><div className="absolute bottom-0 end-0 h-[88%] w-[44%] rounded-t-2xl border-[8px] border-b-0 border-[#2b0f25] bg-[#e6e1d6]"><i className="absolute inset-x-2 top-3 h-6 rounded-md border-4 border-[#2b0f25]" style={{ background: c }} /></div><i className="gates-arm absolute end-[36%] top-[34%] h-5 w-[64%] rounded-full border-[6px] border-[#2b0f25] bg-white" /></div>
          </li>))}</ol>
        <div aria-hidden className="pointer-events-none absolute bottom-0 left-1/2 z-10 -translate-x-1/2 calm:hidden"><div className="gates-walk rtl:-scale-x-100"><Pic img={person} l={l} alt="" sizes="30svh" className="h-[33svh] w-auto max-w-none" /></div></div>
      </div>
      <div aria-hidden className="h-[8svh] border-t-[10px] border-[#2b0f25] bg-[#b8a9bd] calm:hidden" />
    </div>
  );
}
