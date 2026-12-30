/**
 * Marketing pages are static, so their inline scripts cannot carry a fresh nonce; portals are
 * rendered per request and get a strict policy. The two have separate root layouts, so moving
 * between them is always a full page load and the stricter policy really applies.
 */
export const portalPaths = /^\/(?:ar|en)\/(?:company|carrier|point|admin|me|sign-in)(?:\/|$)/;
const dev = process.env.NODE_ENV !== 'production';
const TILES = 'https://tiles.openfreemap.org';

export function contentSecurityPolicy(nonce?: string): string {
  const script = nonce ? `'self' 'nonce-${nonce}' 'strict-dynamic'` : "'self' 'unsafe-inline'";
  return Object.entries({
    'default-src': "'self'",
    'script-src': `${script} 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ''}`,
    'style-src': "'self' 'unsafe-inline'",
    'img-src': `'self' data: blob: ${TILES}`,
    'font-src': "'self'",
    'connect-src': `'self' ${TILES}${dev ? ' ws:' : ''}`,
    'worker-src': "'self' blob:",
    'object-src': "'none'",
    'base-uri': "'self'",
    'form-action': "'self' https://eg.checkout.paymob.com https://checkout.payments.tap.company",
    // The studio in the control room shows the website in a frame. No other site may, and a portal is never framed.
    'frame-ancestors': nonce ? "'none'" : "'self'",
    ...(dev ? {} : { 'upgrade-insecure-requests': '' }),
  }).map(([k, v]) => `${k} ${v}`.trim()).join('; ');
}
export const mapWorkerPolicy = `default-src 'none'; script-src 'self' 'unsafe-eval'; connect-src 'self' ${TILES}`;
export const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(self), microphone=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ...(dev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
];
