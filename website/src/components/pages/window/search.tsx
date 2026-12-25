'use client';
import { useId, useState } from 'react';
import { inputClass } from '@/components/ui/kit';
import { Icon } from '@/components/ui/icon';
import { Link } from '@/i18n/navigation';
import { num } from '@/lib/format';
import { useT } from '@/lib/t';

export interface HelpRow { slug: string; title: string; description: string; words: string; group: string }
/** Arabic is typed many ways: hamzas, taa marbuta and diacritics never stop a match. */
const plain = (s: string): string => s.toLowerCase().replace(/[\u064b-\u065f\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
/** The word without «ال» in front or a pronoun behind. */
const forms = (w: string): string[] => { const a = w.replace(/^(وال|بال|لل|ال)/, ''); return [a, a.replace(/(ها|هم|نا|كم|ي|ه|ك)$/, ''), w.replace(/(ها|هم|نا|كم|ي|ه|ك)$/, '')]; };
const count = (n: number, l: 'ar' | 'en'): string => (n === 1 ? 'إجابة واحدة' : n === 2 ? 'إجابتين' : `${num(n, l)} ${n < 11 ? 'إجابات' : 'إجابة'}`);
export function HelpSearch({ rows, groups }: { rows: HelpRow[]; groups: { id: string; name: string }[] }) {
  const { l, t } = useT(), id = useId(), [q, set] = useState(''), words = plain(q).split(/\s+/).filter(Boolean), hit = rows.filter((r) => { const s = plain(`${r.title} ${r.description} ${r.words}`); return words.every((w) => s.includes(w) || forms(w).some((f) => f.length > 2 && s.includes(f))); });
  return (
    <div>
      <div className="sticky top-[72px] z-20 -mx-4 bg-bg px-4 py-4 md:-mx-10 md:px-10 xl:-mx-16 xl:px-16"><label htmlFor={id} className="sr-only">{t('دوّر في المساعدة', 'Search help')}</label><div className="relative"><Icon name="search" className="pointer-events-none absolute start-5 top-1/2 size-8 -translate-y-1/2" /><input id={id} type="search" value={q} onChange={(e) => set(e.target.value)} placeholder={t('مثلًا: الختم مش مطابق', 'For example: the seal does not match')} className={`${inputClass} min-h-20 border-[6px]! border-ink! ps-16! font-display text-xl! font-bold md:text-3xl!`} /></div><p role="status" className="mt-2 min-h-6 text-lg">{words.length ? hit.length ? t(`${count(hit.length, l)}`, `${hit.length} ${hit.length === 1 ? 'answer' : 'answers'}`) : t('مالقيناش إجابة بالكلام ده. جرّب كلمة تانية، أو اسألنا تحت.', 'Nothing matches those words. Try another, or ask us below.') : ''}</p></div>
      {groups.map((g) => { const list = hit.filter((r) => r.group === g.id); return list.length ? <section key={g.id} className="grid gap-x-12 border-t-[8px] border-ink py-8 md:py-12 lg:grid-cols-[1fr_2fr]"><h2 className="text-3xl font-extrabold md:text-5xl md:leading-snug">{g.name}</h2><ul className="grid gap-x-10 md:grid-cols-2">{list.map((r) => <li key={r.slug} className="border-b-2 border-grout py-4"><Link href={`/help/${r.slug}`} prefetch={false} className="group block"><b className="font-display text-xl font-bold underline-offset-4 group-hover:underline md:text-2xl">{r.title}</b><span className="mt-1 block text-lg leading-relaxed">{r.description}</span></Link></li>)}</ul></section> : null; })}
    </div>
  );
}
