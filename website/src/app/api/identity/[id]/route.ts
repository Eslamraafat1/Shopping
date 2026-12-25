import { getDb } from '@/db/client';
import { loadUserActor } from '@/server/actor';
import { failure } from '@/server/api/kit';
import { getAuth } from '@/server/auth';
import { AppError } from '@/server/errors';
import { viewIdentity } from '@/server/people';

/** Reviewers only. The view is logged before the picture is sent, and nothing may cache it. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const [db, auth] = await Promise.all([getDb(), getAuth()]);
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new AppError('unauthenticated');
    const file = await viewIdentity(db, await loadUserActor(db, session.user.id), (await params).id);
    return new Response(new Uint8Array(file), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-disposition': 'inline', 'content-security-policy': "default-src 'none'" } });
  } catch (error) { return failure(error); }
}
