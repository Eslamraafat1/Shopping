import { getAuth } from '@/server/auth';

const serve = async (request: Request): Promise<Response> => (await getAuth()).handler(request);
export { serve as GET, serve as POST };
