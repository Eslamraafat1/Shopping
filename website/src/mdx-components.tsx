import type { MDXComponents } from 'mdx/types';
import { Link } from '@/i18n/navigation';
import { slug } from '@/lib/slug';

const text = (x: unknown): string => (typeof x === 'string' ? x : Array.isArray(x) ? x.map(text).join('') : x && typeof x === 'object' && 'props' in x ? text((x as { props: { children?: unknown } }).props.children) : '');
/** How every article, help page and legal page is set. Inside links keep the reader's language. */
const components: MDXComponents = {
  h2: ({ children }) => <h2 id={slug(text(children))} className="mt-14 scroll-mt-28 font-display text-3xl font-extrabold leading-snug md:text-4xl">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-9 font-display text-2xl font-bold">{children}</h3>,
  p: ({ children }) => <p className="mt-5 text-lg leading-loose">{children}</p>,
  ul: ({ children }) => <ul className="mt-5 grid gap-3 ps-7 text-lg leading-relaxed [&>li]:relative [&>li]:before:absolute [&>li]:before:-start-7 [&>li]:before:top-[.55em] [&>li]:before:size-3 [&>li]:before:rounded-full [&>li]:before:border-2 [&>li]:before:border-ink [&>li]:before:bg-mango">{children}</ul>,
  ol: ({ children }) => <ol className="mt-5 grid list-decimal gap-3 ps-7 text-lg leading-relaxed marker:font-display marker:font-bold">{children}</ol>,
  a: ({ href = '', children }) => { const c = 'font-semibold underline decoration-mango decoration-[3px] underline-offset-4'; return href.startsWith('/') ? <Link href={href} prefetch={false} className={c}>{children}</Link> : <a href={href} className={c} rel="noopener">{children}</a>; },
  blockquote: ({ children }) => <blockquote className="mt-8 border-s-[12px] border-aubergine ps-6 font-display text-2xl font-bold leading-snug [&>p]:mt-0 [&>p]:text-2xl">{children}</blockquote>,
  table: ({ children }) => <div className="mt-7 overflow-x-auto" tabIndex={0} role="region" aria-label="table"><table className="w-full border-collapse text-start text-base md:text-lg [&_td]:border-t-2 [&_td]:border-grout [&_td]:py-3 [&_td]:pe-6 [&_td]:align-top [&_th]:border-b-4 [&_th]:border-ink [&_th]:py-2 [&_th]:pe-6 [&_th]:text-start [&_th]:font-display">{children}</table></div>,
};
export const useMDXComponents = (): MDXComponents => components;
