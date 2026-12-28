import { animate, spring } from 'animejs';
import type { Mount } from '../live';
import { gsap, progress } from '../stage';
import { folds, outline, signs, type Joint } from './hand';

const mount: Mount = (section, { rtl }) => {
  const one = section.querySelector<HTMLElement>('[data-one]')!, edge = one.querySelector<SVGPathElement>('[data-hand]')!, fold = [...one.querySelectorAll<SVGPathElement>('[data-fold]')], who = [...section.querySelectorAll<HTMLElement>('[data-who]')], now = { ...signs[0]! }; let on = -1, run: { pause: () => unknown } | undefined;
  const draw = () => { edge.setAttribute('d', outline(now)); folds(now).forEach((f, i) => fold[i]!.setAttribute('opacity', String(f.o))); one.style.rotate = `${now.lean * (rtl ? -1 : 1)}deg`; };
  // On a slow phone one outline can take most of a frame. Then every second one is skipped, and scrolling stays smooth.
  let cost = 0, tick = 0;
  const step = () => { if (cost > 4 && ++tick % 2) return; const from = performance.now(); draw(); cost = cost * 0.7 + (performance.now() - from) * 0.3; };
  const show = (i: number) => {
    if (i === on) return; const back = i < on, old = who[on], next = who[i]!; on = i; run?.pause();
    run = animate(now, { ...(Object.fromEntries(Object.entries(signs[i]!)) as Record<Joint, number>), duration: 700, ease: spring({ bounce: 0.35, duration: 650 }), onUpdate: step, onComplete: draw });
    if (old) { const w = old.querySelector('[data-word]')!; gsap.killTweensOf(w); gsap.to(w, { yPercent: back ? 105 : -105, duration: 0.45, ease: 'power3.in', onComplete: () => { old.style.visibility = 'hidden'; } }); gsap.to(old.querySelector('[data-line]'), { autoAlpha: 0, duration: 0.2 }); }
    next.style.visibility = 'visible'; const w = next.querySelector('[data-word]')!; gsap.killTweensOf(w); gsap.fromTo(w, { yPercent: back ? -105 : 105 }, { yPercent: 0, duration: 0.6, delay: old ? 0.25 : 0, ease: 'back.out(1.4)' }); gsap.fromTo(next.querySelector('[data-line]'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.4, delay: 0.4 });
  };
  const stop = progress(section, (p) => { show(Math.min(3, Math.floor(p * 4))); one.style.transform = `translateY(${Math.sin(p * Math.PI * 8) * 1.5}%)`; });
  return () => { stop(); run?.pause(); gsap.killTweensOf(section.querySelectorAll('[data-word],[data-line]')); for (const n of [one, ...section.querySelectorAll<HTMLElement>('[data-who],[data-line]')]) n.removeAttribute('style'); gsap.set(section.querySelectorAll('[data-word]'), { clearProps: 'transform' }); };
};
export default mount;
