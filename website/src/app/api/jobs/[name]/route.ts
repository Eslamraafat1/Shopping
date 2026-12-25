import { getDb } from '@/db/client';
import { safeEqual } from '@/server/crypto';
import { jobs, runJob, type JobName } from '@/server/jobs';

/** Called by a scheduler with `Authorization: Bearer $CRON_SECRET`. Vercel Cron sends a GET. */
async function serve(request: Request, { params }: { params: Promise<{ name: string }> }): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(request.headers.get('authorization') ?? '', `Bearer ${secret}`)) return Response.json({ error: { code: 'unauthenticated' } }, { status: 401 });
  const { name } = await params;
  if (!Object.hasOwn(jobs, name)) return Response.json({ error: { code: 'not_found' } }, { status: 404 });
  return Response.json(await runJob(await getDb(), name as JobName));
}
export { serve as GET, serve as POST };
