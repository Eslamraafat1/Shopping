import { openApiDocument } from '@/server/api';

export const GET = (): Response => Response.json(openApiDocument(), { headers: { 'cache-control': 'public, max-age=300' } });
