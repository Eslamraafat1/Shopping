import { after } from 'next/server';
import { getDb } from '@/db/client';
import { handle } from '@/server/api';
import { getAuth } from '@/server/auth';
import { keepUp } from '@/server/jobs';

export const maxDuration = 60;
const serve = async (request: Request): Promise<Response> => {
  const db = await getDb(), answer = await handle(request, { db, auth: await getAuth() });
  if (process.env.JOBS_AFTER_REQUESTS === '1' && answer.ok) after(() => keepUp(db, request.method !== 'GET'));
  return answer;
};
export { serve as GET, serve as POST, serve as PATCH, serve as PUT, serve as DELETE };
