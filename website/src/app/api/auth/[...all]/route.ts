import { getAuth } from '@/server/auth';
import { callerIp } from '@/server/caller';

/** The library reads the first address in the header, which a caller can invent. It gets the one our proxy saw. */
const serve = async (request: Request): Promise<Response> => {
  const headers = new Headers(request.headers);
  if (headers.has('x-forwarded-for')) headers.set('x-forwarded-for', callerIp(headers));
  return (await getAuth()).handler(new Request(request, { headers }));
};
export { serve as GET, serve as POST };
