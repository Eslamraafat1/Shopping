/** Our own drawing of how waiting feels, not measured data. Time is hours after noon on day one. */
export const joy = (h: number): number => (h <= 0 ? 0.55 : h < 4 ? 0.55 + 0.4 * Math.sin((h / 4) * Math.PI / 2) : Math.max(0.05, 0.95 * Math.exp(-(h - 4) / 21) + 0.035 * Math.sin(h / 3.2)));
/** Scroll to hours: the first afternoon takes most of the scroll, the days after it rush by. */
export const hours = (p: number): number => (p < 0.6 ? (p / 0.6) * 5.5 : 5.5 + Math.pow((p - 0.6) / 0.4, 1.5) * 72);
export const END = 77.5, W = 1000, H = 300;
/** The first afternoon gets 60% of the width, so both stories are readable on one axis. */
export const xAt = (h: number): number => (h <= 5.5 ? (h / 5.5) * 0.6 : 0.6 + Math.pow((h - 5.5) / 72, 1 / 1.5) * 0.4) * W;
export const yAt = (h: number): number => H - 14 - joy(h) * (H - 40);
export const curve = (): string => Array.from({ length: 121 }, (_, i) => { const h = hours(i / 120); return `${i ? 'L' : 'M'}${xAt(h).toFixed(1)} ${yAt(h).toFixed(1)}`; }).join('');
