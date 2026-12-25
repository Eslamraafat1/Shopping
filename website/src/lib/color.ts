const channel = (v: number): number => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminance(hex: string): number { const n = Number.parseInt(hex.slice(1), 16); return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255); }
/** Ink or white, whichever reads better on a brand's own colour. */
export const inkOn = (hex: string): '#2B0F25' | '#FFFFFF' => { const l = /^#[0-9a-fA-F]{6}$/.test(hex) ? luminance(hex) : 0; return 1.05 / (l + 0.05) >= (l + 0.05) / (luminance('#2B0F25') + 0.05) ? '#FFFFFF' : '#2B0F25'; };
