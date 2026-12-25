import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { calm, onMotionChange } from '@/lib/motion';

/** One clock for everything: Lenis moves the page on GSAP's ticker, and ScrollTrigger reads the result. */
export function smooth(): () => void {
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.14, prevent: (n) => !!n.closest('dialog, .maplibregl-map, [data-own-scroll]') }), tick = (t: number) => lenis.raf(t * 1000);
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
  const off = onMotionChange(() => { if (calm()) end(); });
  const end = () => { off(); gsap.ticker.remove(tick); lenis.destroy(); };
  return end;
}
