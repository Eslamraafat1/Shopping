import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { shipments } from '@/db/schema';
import { loadUserActor } from '@/server/actor';
import { failure } from '@/server/api/kit';
import { getAuth } from '@/server/auth';
import { AppError } from '@/server/errors';
import { liveStream, wantsFor } from '@/server/live';

export async function GET(request: Request): Promise<Response> {
  try {
    const db = await getDb(), code = new URL(request.url).searchParams.get('code');
    if (code) {
      const [s] = await db.select({ id: shipments.id }).from(shipments).where(eq(shipments.code, code.toUpperCase()));
      if (!s) throw new AppError('not_found');
      return liveStream(wantsFor(null, s.id), request.signal);
    }
    const session = await (await getAuth()).api.getSession({ headers: request.headers });
    if (!session) throw new AppError('unauthenticated');
    return liveStream(wantsFor(await loadUserActor(db, session.user.id)), request.signal);
  } catch (error) { return failure(error); }
}
