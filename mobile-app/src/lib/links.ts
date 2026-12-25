/** A web link, a scanned label and an in-app path all end up on the same screen. */
export function appPath(input: string): string {
  // In https links the host goes; in belmarra://track/CODE the first word is already the path.
  const path = `/${input.replace(/^https?:\/\/[^/]*/i, '').replace(/^[a-z][a-z0-9+.-]*:\/\/(?:.*\/--\/)?/i, '').replace(/^\/+/, '')}`;
  const clean = path.replace(/^\/(?:ar|en)(?=\/|$)/, '') || '/';
  const track = /^\/track\/([2-9A-Za-z]{12})(?:[/?#]|$)/.exec(clean);
  if (track) return `/track/${track[1]!.toUpperCase()}`;
  const shared = /^\/shared\/([\w-]{20,100})(?:[/?#]|$)/.exec(clean);
  if (shared) return `/shared/${shared[1]}`;
  return clean;
}
/** A label holds the code, or a tracking link that ends with it. A seal holds its number. */
export const scannedValue = (raw: string): string => (raw.trim().split(/[?#]/)[0]!.split('/').filter(Boolean).pop() ?? '').toUpperCase();
export const trackingCode = (raw: string): string | null => (/^[2-9A-Z]{12}$/.test(scannedValue(raw)) ? scannedValue(raw) : null);
