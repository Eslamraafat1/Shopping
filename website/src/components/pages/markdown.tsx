import type { ReactNode } from 'react';
import { useMDXComponents } from '@/mdx-components';

type Tag = 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'a' | 'blockquote' | 'table';
const cells = (row: string): string[] => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
/** Text written in the control room: headings, lists, quotes, tables, bold words and links. It never becomes raw HTML, so nothing typed there can run. */
export function Markdown({ text }: { text: string }) {
  const kit = useMDXComponents() as unknown as Record<Tag, (p: { children?: ReactNode; href?: string }) => ReactNode>;
  const inline = (s: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/).map((x, i) => {
    if (x.startsWith('**') && x.endsWith('**') && x.length > 4) return <strong key={i}>{x.slice(2, -2)}</strong>;
    const m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(x); if (!m) return x;
    return /^(\/(?!\/)|https?:\/\/|mailto:|tel:)/.test(m[2]!) ? <kit.a key={i} href={m[2]!}>{m[1]}</kit.a> : m[1];
  });
  const lines = (b: string) => b.split('\n').map((x) => x.trim()).filter(Boolean);
  return <>{text.replaceAll('\r', '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b, i) => {
    if (b.startsWith('### ')) return <kit.h3 key={i}>{b.slice(4)}</kit.h3>;
    if (/^##? /.test(b)) return <kit.h2 key={i}>{b.replace(/^##? /, '')}</kit.h2>;
    const all = lines(b);
    if (all.every((x) => /^[-*] /.test(x))) return <kit.ul key={i}>{all.map((x) => <li key={x}>{inline(x.slice(2))}</li>)}</kit.ul>;
    if (all.every((x) => /^\d+[.)] /.test(x))) return <kit.ol key={i}>{all.map((x) => <li key={x}>{inline(x.replace(/^\d+[.)] /, ''))}</li>)}</kit.ol>;
    if (all.every((x) => x.startsWith('>'))) return <kit.blockquote key={i}><kit.p>{inline(all.map((x) => x.replace(/^>\s?/, '')).join(' '))}</kit.p></kit.blockquote>;
    if (all.length > 2 && all.every((x) => x.startsWith('|')) && /^[|\s:-]+$/.test(all[1]!)) return <kit.table key={i}><thead><tr>{cells(all[0]!).map((c) => <th key={c} scope="col">{inline(c)}</th>)}</tr></thead><tbody>{all.slice(2).map((r) => <tr key={r}>{cells(r).map((c, k) => <td key={k}>{inline(c)}</td>)}</tr>)}</tbody></kit.table>;
    return <kit.p key={i}>{inline(all.join(' '))}</kit.p>;
  })}</>;
}
