import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brand, type Locale } from '@/config/brand';
import { fillFacts } from '@/config/legal-facts';
import { answers } from '@/content/answers';
import { articles } from '@/content/blog';
import { homeQuestions } from '@/content/faq';
import { helpPages } from '@/content/help';
import { legalPages } from '@/content/legal';
import { tFor } from './pair';
import { urlOf } from './seo';

/** Every page that also exists as plain Markdown: its address plus `.md`. */
export const markdownPaths = (): string[] => [...answers.map((x) => (x.path === '/' ? '/home' : x.path)), ...articles.map((x) => `/blog/${x.slug}`), ...helpPages.map((x) => `/help/${x.slug}`), ...legalPages.map((x) => `/${x.slug}`)];
/** An article as plain text. The legal pages take their facts from brand.ts, and so does the copy. */
const file = async (dir: string, slug: string, l: Locale) => fillFacts(await readFile(join(process.cwd(), 'src', 'content', dir, `${slug}.${l}.mdx`), 'utf8'));
export async function markdownOf(path: string, l: Locale): Promise<string | null> {
  const t = tFor(l), i = l === 'ar' ? 0 : 1, [dir, slug] = path.slice(1).split('/') as [string, string | undefined], real = path === '/home' ? '/' : path, end = `\n\n---\n${brand.name[l]}: ${urlOf(l, real)}\n`;
  const long = async (from: string, p: { slug: string; ar: { title: string; description: string }; en: { title: string; description: string } }, more = '') => `# ${p[l].title}\n\n${p[l].description}${more}\n\n${(await file(from, p.slug, l)).trim()}${end}`;
  if (dir === 'blog' && slug) { const a = articles.find((x) => x.slug === slug); return a ? long('blog', a, `\n\n${t('نُشر', 'Published')}: ${a.date}\n\n> ${a.answer[l]}`) : null; }
  if (dir === 'help' && slug) { const h = helpPages.find((x) => x.slug === slug); return h ? long('help', h) : null; }
  const legal = legalPages.find((x) => `/${x.slug}` === path); if (legal) return long('legal', legal, `\n\n${t('آخر تعديل', 'Last updated')}: ${legal.updated}`);
  const a = answers.find((x) => x.path === real); if (!a) return null;
  const questions = real === '/' ? `\n\n## ${t('أسئلة', 'Questions')}\n\n${homeQuestions(l).map((q) => `### ${q.q}\n\n${q.a}`).join('\n\n')}` : '';
  return `# ${a.title[i]}\n\n## ${a.q[i]}\n\n${a.a[i]}\n\n## ${t('حقايق', 'Facts')}\n\n${a.facts.map((f) => `- ${f[i]}`).join('\n')}${questions}${end}`;
}
