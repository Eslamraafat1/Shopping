import { z } from 'zod';
import * as W from '../site';
import { endpoint, idParams } from './kit';

const slug = z.object({ slug: W.slugSchema });
export const siteApi = [
  endpoint({ method: 'GET', path: '/admin/site', tag: 'Admin', summary: 'The website as the owner changed it, and its earlier versions', access: 'user', handler: (c) => W.siteDesk(c.db, c.actor) }),
  endpoint({ method: 'PUT', path: '/admin/site', tag: 'Admin', summary: 'Publish changes to the website', access: 'user', body: z.object({ base: z.string().max(64).nullable(), value: W.siteSchema }), handler: (c, i) => W.publishSite(c.db, c.actor, i.body.value, i.body.base) }),
  endpoint({ method: 'POST', path: '/admin/site/versions/{id}/restore', tag: 'Admin', summary: 'Put an earlier version of the website back', access: 'user', params: idParams, handler: (c, i) => W.restoreSite(c.db, c.actor, i.params.id) }),
  endpoint({ method: 'GET', path: '/admin/site/catalogue', tag: 'Admin', summary: 'Every fixed text and picture on the website', access: 'user', handler: (c) => W.siteCatalogue(c.actor) }),
  endpoint({ method: 'POST', path: '/admin/site/images', tag: 'Admin', summary: 'Upload a picture for the website', access: 'user', body: z.object({ image: z.string().min(100).max(11_500_000) }), handler: (c, i) => W.saveSiteImage(c.db, c.actor, i.body.image) }),
  endpoint({ method: 'GET', path: '/admin/articles', tag: 'Admin', summary: 'Journal articles', access: 'user', handler: (c) => W.listArticles(c.db, c.actor) }),
  endpoint({ method: 'PUT', path: '/admin/articles/{slug}', tag: 'Admin', summary: 'Write or change a journal article', access: 'user', params: slug, body: W.articleSchema, handler: (c, i) => W.saveArticle(c.db, c.actor, i.params.slug, i.body) }),
  endpoint({ method: 'DELETE', path: '/admin/articles/{slug}', tag: 'Admin', summary: 'Delete an article written here', access: 'user', params: slug, handler: (c, i) => W.deleteArticle(c.db, c.actor, i.params.slug) }),
];
