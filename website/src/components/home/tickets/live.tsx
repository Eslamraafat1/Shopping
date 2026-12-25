import { animate } from 'animejs';
import type { Mount } from '../live';
import { ease, progress, span } from '../stage';

/** Each ticket slides over the last one and stops exactly one notch lower. Then one punch bites through all four; wider on top, so every colour below shows as a ring. */
const mount: Mount = (section, { rtl }) => {
  const list = [...section.querySelectorAll<HTMLElement>('[data-ticket]')], punch = section.querySelector<HTMLElement>('[data-punch]')!, chip = section.querySelector<HTMLElement>('.punched')!; let bitten = false; const hole = { r: 0, fall: 0 }, jaw = { y: 0 }; let run: { pause: () => unknown }[] = [];
  const paint = () => { list.forEach((e, i) => e.style.setProperty('--hole', `${Math.max(0, hole.r - (3 - (3 - i)) * 0)}px`)); list.forEach((e, i) => e.style.setProperty('--hole', `${hole.r * (0.42 + i * 0.2)}px`)); chip.style.transform = `translate(-50%, -50%) translateY(${hole.fall}px)`; punch.style.setProperty('--jaw', `${jaw.y}px`); };
  const bite = (on: boolean) => { if (on === bitten) return; bitten = on; run.forEach((r) => r.pause()); run = on ? [animate(jaw, { y: [0, 46, 0], duration: 520, ease: 'inOutQuad', onUpdate: paint }), animate(hole, { r: 100, duration: 160, delay: 200, ease: 'outQuad', onUpdate: paint }), animate(hole, { fall: [0, -16, 0], duration: 500, delay: 260, ease: 'outBounce', onUpdate: paint })] : [animate(hole, { r: 0, fall: 0, duration: 180, onUpdate: paint })]; };
  const stop = progress(section, (p) => {
    list.forEach((e, i) => { const a = i === 0 ? -0.04 : i * 0.2 - 0.06, k = ease(span(p, a, a + 0.17)), side = i % 2 ? 1 : -1; e.style.visibility = k > 0.001 ? 'visible' : 'hidden'; e.style.transform = `translate(${(1 - k) * 115 * side * (rtl ? -1 : 1)}%, 0) rotate(${(1 - k) * 9 * side}deg)`; });
    const near = ease(span(p, 0.74, 0.82)), away = ease(span(p, 0.92, 1)); punch.style.transform = `translateY(${(1 - near) * -130 - away * 130}%)`; punch.style.visibility = near > 0.01 && away < 0.99 ? 'visible' : 'hidden'; bite(p > 0.835);
  });
  paint();
  return () => { stop(); run.forEach((r) => r.pause()); for (const e of [punch, chip, ...list]) { const i = e.style.getPropertyValue('--i'); e.removeAttribute('style'); if (i) e.style.setProperty('--i', i); } };
};
export default mount;
