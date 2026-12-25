import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const span = (x: number, a: number, b: number): number => clamp((x - a) / (b - a));
export const ease = (x: number): number => x * x * (3 - 2 * x);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Progress 0..1 while a pinned section holds the screen. The pin itself is CSS sticky; this only reads. */
export function progress(section: HTMLElement, f: (p: number, self: ScrollTrigger) => void): () => void {
  const st = ScrollTrigger.create({ trigger: section, start: () => `top top+=${head()}`, end: 'bottom bottom', invalidateOnRefresh: true, onUpdate: (s) => f(s.progress, s), onRefresh: (s) => f(s.progress, s) });
  f(st.progress, st); return () => st.kill();
}
export const head = (): number => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head')) * parseFloat(getComputedStyle(document.documentElement).fontSize);
/** Runs only while the element is on screen and the tab is open. */
export function whileSeen(el: Element, frame: (t: number, dt: number) => void): () => void {
  let seen = false, id = 0, last = 0;
  const loop = (t: number) => { frame(t / 1000, Math.max(0, Math.min(0.05, (t - last) / 1000))); last = t; id = requestAnimationFrame(loop); };
  const sync = () => { const on = seen && !document.hidden; if (on && !id) { last = performance.now(); id = requestAnimationFrame(loop); } else if (!on && id) { cancelAnimationFrame(id); id = 0; } };
  const see = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; sync(); }); see.observe(el); document.addEventListener('visibilitychange', sync);
  return () => { see.disconnect(); document.removeEventListener('visibilitychange', sync); cancelAnimationFrame(id); };
}
