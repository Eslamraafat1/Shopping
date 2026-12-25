import { getDb } from '@/db/client';
import { handle } from '@/server/api';
import { getAuth } from '@/server/auth';

const serve = async (request: Request): Promise<Response> => handle(request, { db: await getDb(), auth: await getAuth() });
export { serve as GET, serve as POST, serve as PATCH, serve as PUT, serve as DELETE };
