'use client';
import { useState } from 'react';
import type { Img } from '@/components/ui/pic';
import { Pic } from '@/components/ui/pic';
import { Field } from '@/components/scenes/live';
import { useT } from '@/lib/t';
import { World } from './world';

/** The parcel on the safety page: turn it by hand, or ask for a side by name. */
export function Inspect({ still }: { still: Img }) {
  const { l, t } = useT(), [face, set] = useState<number | undefined>(undefined), [held, hold] = useState(false);
  const sides = [[t('البوليصة', 'The label'), t('اسم أول بس ونقطة الاستلام. مفيش عنوان بيت ولا رقم موبايل.', 'A first name and a pickup point. No home address, no phone number.')], [t('الختم', 'The seal'), t('رقم مابيتكررش. لو اتفتح بيبان، ولو الرقم اختلف التسليم بيقف.', 'A number used once. If it is opened it shows; if the number differs, the hand-over stops.')], [t('الصورة', 'The photo'), t('اللي جوه اتصوّر قبل القفل. ماحدش بيشيل حاجة مش عارفها.', 'What is inside was photographed before closing. Nobody carries an unknown.')], [t('الوش التاني', 'The other side'), t('الوش ده لفوق. المكتوب بيقول يتشال إزاي.', 'This way up: how to carry it is written on it.')]] as const;
  return (
    <div className="grid items-center gap-6 lg:grid-cols-[1.35fr_1fr]">
      <div className="relative"><World scene="parcel" className="h-[52svh] min-h-[20rem] md:h-[70svh]" data={{ rtl: l === 'ar', face, words: [t('لـ: منى', 'To: Mona'), t('نقطة لقاء الدقي', 'Dokki meeting point'), t('قبل ٦ المسا', 'Before 6 pm'), t('قبل القفل', 'Before sealing'), t('لفوق', 'This way up')], onTurn: () => { hold(true); set(undefined); } }}><span className="grid size-full place-items-center"><Pic img={still} l={l} alt="" sizes="(min-width: 1024px) 40vw, 80vw" className="w-[70%] max-w-xl" /></span></World>
        <p aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-2 text-center font-display text-xl font-bold transition-opacity duration-500 calm:hidden ${held ? 'opacity-0' : ''}`}>{t('امسكه ولفّه', 'Grab it and turn it')}</p></div>
      <div className="grid gap-3">{sides.map(([a, b], i) => <button key={a} type="button" aria-expanded={face === i} onClick={() => set(face === i ? undefined : i)} className="group border-[6px] border-[#2b0f25] bg-white px-5 py-3 text-start text-[#2b0f25] transition-transform hover:translate-x-[calc(var(--flow,1)*.4rem)] aria-expanded:bg-mango md:px-7 md:py-4"><b className="block font-display text-2xl font-extrabold md:text-4xl md:leading-normal">{a}</b><span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 group-aria-expanded:grid-rows-[1fr]"><span className="overflow-hidden text-lg leading-relaxed">{b}</span></span></button>)}</div>
    </div>
  );
}
const inks = [['#ffa91f', 'مانجا', 'Mango'], ['#1fa9d6', 'سماوي', 'Sky'], ['#a4cf3f', 'فستقي', 'Pistachio'], ['#f0a4d3', 'بمبي', 'Pink'], ['#6a1b52', 'باذنجاني', 'Aubergine'], ['#d9572f', 'طوبي', 'Brick']] as const;
/** Type your shop's name and it is on the parcel, in your colour, from every side. Nothing is sent anywhere. */
export function Yours({ still }: { still: Img }) {
  const { l, t } = useT(), [name, setName] = useState(''), [ink, setInk] = useState<string>(inks[0][0]);
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.35fr]">
      <div className="grid gap-7"><label className="grid gap-2 text-xl font-semibold">{t('اسم محلك', 'Your shop’s name')}<input value={name} maxLength={18} onChange={(e) => setName(e.target.value)} placeholder={t('اكتبه هنا', 'Write it here')} className="w-full border-b-[8px] border-current bg-transparent py-2 font-display text-[clamp(2.2rem,5vw,4.6rem)] font-extrabold leading-[1.4] outline-offset-8 placeholder:text-current placeholder:opacity-55" /></label>
        <fieldset><legend className="text-xl font-semibold">{t('لونك', 'Your colour')}</legend><div className="mt-3 flex flex-wrap gap-3">{inks.map(([c, a, e]) => <button key={c} type="button" aria-label={t(a, e)} aria-pressed={ink === c} onClick={() => setInk(c)} className="size-14 rounded-full border-[6px] border-[#2b0f25] outline-offset-4 transition-transform aria-pressed:scale-90 aria-pressed:ring-[6px] aria-pressed:ring-white" style={{ background: c }} />)}</div></fieldset>
        <p className="text-lg">{t('ده للتجربة على شاشتك بس. مابيتبعتش ولا بيتحفظ.', 'This stays on your screen. It is not sent or saved.')}</p></div>
      <World scene="parcel" className="h-[52svh] min-h-[20rem] md:h-[74svh]" data={{ rtl: l === 'ar', name: name.trim() || t('محلك', 'Your shop'), colour: ink }}><span className="grid size-full place-items-center"><Pic img={still} l={l} alt="" sizes="(min-width: 1024px) 45vw, 80vw" className="w-[70%] max-w-xl" /></span></World>
    </div>
  );
}
/** Ten thousand parcels as a sea. The flat field of dots stands in for it where there is no 3D. */
export function Sea({ who }: { who: string[] }) {
  const { l, t } = useT(), [label, set] = useState<HTMLElement | null>(null);
  return <div aria-hidden className="relative" dir="ltr"><World scene="sea" now className="h-[52svh] min-h-[20rem] overflow-hidden" data={{ words: [t('طرد', 'Parcel'), ...who], rtl: l === 'ar', label }}><Field who={who} /></World><div className="pointer-events-none absolute inset-0 overflow-hidden"><p ref={set} style={{ opacity: 0 }} className="absolute left-0 top-0 whitespace-nowrap rounded-xl border-[5px] border-[#ffa91f] bg-white px-4 py-1 font-display text-lg font-extrabold text-[#2b0f25] md:text-2xl" dir={l === 'ar' ? 'rtl' : 'ltr'} /></div></div>;
}
