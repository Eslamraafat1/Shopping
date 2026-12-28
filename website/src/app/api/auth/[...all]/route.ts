import { getAuth } from '@/server/auth';
import { asProxySaw } from '@/server/caller';

/** The library trusts the first address in the header, which a caller can invent. */
const serve = async (request: Request): Promise<Response> => (await getAuth()).handler(asProxySaw(request));
export { serve as GET, serve as POST };
