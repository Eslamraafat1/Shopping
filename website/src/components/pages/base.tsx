import type { CSSProperties, ReactNode } from 'react';
import type { Locale } from '@/config/brand';
import { stopName } from '@/config/nav';
import { Go, Plain, To } from '@/components/site/go';
import { answers } from '@/content/answers';
import { crumbs } from '@/lib/seo';
import { tFor } from '@/lib/pair';

export const Ld = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
/** Where this page sits on the network. */
export function Crumbs({ l, trail, className = '' }: { l: Locale; trail: { name: string; path: string }[]; className?: string }) {
  return (
    <nav aria-label={tFor(l)('مكانك على الخط', 'You are here')} className={`font-semibold ${className}`}><ol className="flex flex-wrap items-center gap-x-3">{[{ name: stopName('/', l)!, path: '/' }, ...trail].map((x, i, all) => <li key={x.path} className="flex items-center gap-3">{i ? <span aria-hidden className="h-1 w-6 rounded-full bg-current" /> : null}{i === all.length - 1 ? <span aria-current="page">{x.name}</span> : <To href={x.path} l={l} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{x.name}</To>}</li>)}</ol><Ld data={crumbs(l, trail)} /></nav>
  );
}
export const pad = 'px-4 md:px-10 xl:px-16';
export function Sec({ id, className = '', children, pin, style, label }: { id?: string; className?: string; children: ReactNode; pin?: number; style?: CSSProperties; label?: string }) {
  return <section id={id} aria-label={label} className={`relative ${pin ? 'pinned' : ''} ${className}`} style={{ ...style, ...(pin ? { '--pin': pin } : {}) } as CSSProperties}>{children}</section>;
}
export const H2 = ({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) => <h2 id={id} className={`text-[clamp(2.1rem,4.8vw,4.8rem)] font-extrabold leading-[1.2] ${className}`}>{children}</h2>;
export interface Qa { q: string; a: ReactNode; text?: string }
/** Questions in plain sight: opened by the reader, always in the HTML. */
export function Questions({ l, items, title, className = '' }: { l: Locale; items: Qa[]; title: string; className?: string }) {
  return (
    <section className={`${pad} py-16 md:py-24 ${className}`}>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr]"><H2 className="lg:sticky lg:top-28 lg:self-start">{title}</H2>
        <div className="border-t-4 border-ink">{items.map((x) => <details key={x.q} className="group border-b-4 border-ink"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-3 font-display text-xl font-bold md:text-2xl [&::-webkit-details-marker]:hidden">{x.q}<span aria-hidden className="size-6 shrink-0 rounded-full border-[6px] border-current group-open:bg-mango" /></summary><div className="max-w-3xl pb-6 text-lg leading-loose">{x.a}</div></details>)}</div>
      </div>
      <Ld data={{ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: l, mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.text ?? String(x.a) } })) }} />
    </section>
  );
}
const fields = { mango: 'bg-mango text-on-line', sky: 'bg-sky text-on-line', pistachio: 'bg-pistachio text-on-line', aubergine: 'bg-[#6a1b52] text-white', ink: 'bg-[#2b0f25] text-white' } as const;
/** Every page ends at an interchange: one thing to do here, one line to change to. */
export function NextStop({ l, title, href, action, next, tone = 'mango', children }: { l: Locale; title: string; href: string; action: string; next: string; tone?: keyof typeof fields; children?: ReactNode }) {
  const t = tFor(l), dark = tone === 'aubergine' || tone === 'ink';
  return (
    <section className={`${fields[tone]} overflow-hidden`}>
      <div className={`${pad} grid gap-8 py-16 md:py-24`}>
        <H2 className="max-w-5xl text-[clamp(2.4rem,6.4vw,6.4rem)]">{title}</H2>{children ? <p className="max-w-2xl text-xl">{children}</p> : null}
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4"><Go href={href} l={l} big tone={dark ? 'mango' : 'ink'} {...(dark ? { className: 'text-[#2b0f25]!' } : { className: 'bg-[#2b0f25]! text-white!' })}>{action}</Go><Plain href={next} l={l} className={dark ? '' : 'decoration-white'}>{t('المحطة الجاية:', 'Next stop:')} {stopName(next, l)}</Plain></div>
      </div>
      <svg viewBox="0 0 1200 60" className="-mb-px block w-full rtl:-scale-x-100" fill="none" aria-hidden><path d="M-10 18H760l28 24H1210" stroke="currentColor" strokeWidth="9" /><circle cx="774" cy="30" r="13" fill={dark ? '#6a1b52' : '#fff'} stroke="currentColor" strokeWidth="7" /></svg>
    </section>
  );
}
/** The page's main question, answered at once in 40 to 60 words. */
export function Direct({ l, path }: { l: Locale; path: string }) {
  const x = answers.find((a) => a.path === path)!, i = l === 'ar' ? 0 : 1;
  return <section className="border-y-[8px] border-ink bg-surface"><div className={`${pad} grid gap-x-14 gap-y-4 py-10 md:py-14 lg:grid-cols-[1fr_1.9fr]`}><h2 className="font-display text-3xl font-extrabold leading-snug md:text-4xl md:leading-snug">{x.q[i]}</h2><p className="text-xl leading-loose md:text-2xl md:leading-[1.8]">{x.a[i]}</p></div></section>;
}
/** For pages that belong to someone else: our header and footer step aside. A `body:has()` rule would do it too, but it makes the browser restyle every page whenever anything is added to the body. */
export const ShopOnly = () => <style>{'body > :is(header, footer), .site-header { display: none; }'}</style>;
