import { brand } from '@/config/brand';

/** Proves to Android that the app may open our links. ANDROID_CERT_SHA256 takes one or more fingerprints, separated by commas. */
export const dynamic = 'force-dynamic';
export function GET() {
  const prints = (process.env.ANDROID_CERT_SHA256 ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  return Response.json(prints.length ? [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: brand.bundleId, sha256_cert_fingerprints: prints } }] : []);
}
