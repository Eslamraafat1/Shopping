import type { NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { contentSecurityPolicy, portalPaths } from './config/security';
import { routing } from './i18n/routing';

const locale = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  if (!portalPaths.test(request.nextUrl.pathname)) return locale(request);
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = contentSecurityPolicy(nonce);
  // Next reads the nonce from the request's own policy header and puts it on every script it writes.
  request.headers.set('content-security-policy', policy);
  request.headers.set('x-nonce', nonce);
  const response = locale(request);
  response.headers.set('content-security-policy', policy);
  response.headers.set('x-frame-options', 'DENY');
  return response;
}
export const config = { matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'] };
