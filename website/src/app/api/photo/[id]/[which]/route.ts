import { getDb } from '@/db/client';
import { loadUserActor } from '@/server/actor';
import { failure } from '@/server/api/kit';
import { getAuth } from '@/server/auth';
import { AppError } from '@/server/errors';
import { carrierFace, handoverPhoto, myFace, sealPhoto } from '@/server/photos';

export async function GET(request: Request, { params }: { params: Promise<{ id: string; which: string }> }): Promise<Response> {
  try {
    const session = await (await getAuth()).api.getSession({ headers: request.headers });
    if (!session) throw new AppError('unauthenticated');
    const db = await getDb(), actor = await loadUserActor(db, session.user.id), { id, which } = await params;
    const file = which === 'seal' ? await sealPhoto(db, actor, id) : id === 'me' ? await myFace(db, actor) : which.startsWith('carrier-') ? await carrierFace(db, actor, id, Number(which.slice(8)) || 0) : await handoverPhoto(db, actor, id, Number(which));
    return new Response(new Uint8Array(file), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  } catch (error) { return failure(error); }
}
