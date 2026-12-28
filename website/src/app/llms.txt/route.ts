import { brand } from '@/config/brand';
import { answers } from '@/content/answers';
import { articles } from '@/content/blog';
import { helpPages } from '@/content/help';
import { legalPages } from '@/content/legal';
import { urlOf } from '@/lib/seo';

export const dynamic = 'force-static';
export function GET() {
  const home = answers[0]!, md = (path: string, l: 'ar' | 'en' = 'en') => `${urlOf(l, path === '/' ? '/home' : path)}.md`;
  return new Response(`# ${brand.name.en} (${brand.name.ar})

> ${home.a[1]}

${home.facts.map((f) => `- ${f[1]}`).join('\n')}

Every page exists in Arabic and English. Replace /en/ with /ar/ in any address below for the Arabic text. Figures that depend on live trips are on the pages themselves.

## Key pages

${answers.map((a) => `- [${a.title[1]}](${md(a.path)}): ${a.q[1]}`).join('\n')}

## Articles

${articles.map((a) => `- [${a.en.title}](${md(`/blog/${a.slug}`)}): ${a.en.description}`).join('\n')}

## Help

${helpPages.map((h) => `- [${h.en.title}](${md(`/help/${h.slug}`)}): ${h.en.description}`).join('\n')}

## Developers

- [API guide](${urlOf('en', '/developers')}): test keys, shipments, signed webhooks and the shop widget
- [OpenAPI description](${urlOf('en', '/').replace(/\/en$/, '')}/api/docs): the full machine-readable reference

## Optional

${legalPages.map((x) => `- [${x.en.title}](${md(`/${x.slug}`)}): ${x.en.description}`).join('\n')}
`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
