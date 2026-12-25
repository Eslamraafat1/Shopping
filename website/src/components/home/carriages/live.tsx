import type { Mount } from '../live';
import { clamp, gsap, progress } from '../stage';

/** The train follows the scroll with a little weight: straps swing, wheels turn, the couplings stretch when it pulls away. */
const mount: Mount = (section, { rtl }) => {
  const stage = section.querySelector<HTMLElement>('.stage')!, train = section.querySelector<HTMLElement>('[data-train]')!, sway = [...section.querySelectorAll<HTMLElement>('[data-sway]')], cars = [...section.querySelectorAll<HTMLElement>('[data-car]')], wheels = [...section.querySelectorAll<HTMLElement>('[data-wheel]')], links = [...section.querySelectorAll<HTMLElement>('[data-link]')], seat = section.querySelector<HTMLElement>('[data-dot]')!, way = rtl ? 1 : -1;
  let far = 0, goal = 0, at = 0, v = 0, tilt = 0, spin = 0, centres: number[] = [], w = 0;
  const size = () => { w = stage.clientWidth; far = Math.max(0, train.scrollWidth - w); centres = cars.map((c) => (rtl ? train.scrollWidth - (c.offsetLeft + c.offsetWidth / 2) : c.offsetLeft + c.offsetWidth / 2)); };
  size(); const watch = new ResizeObserver(size); watch.observe(train); watch.observe(stage);
  const stop = progress(section, (p) => { goal = p * far; });
  const tick = () => {
    const old = at; at += (goal - at) * 0.16; v = at - old; if (Math.abs(v) < 0.02 && Math.abs(tilt) < 0.05 && Math.abs(spin) < 0.05) return;
    spin += (v - spin) * 0.12 - tilt * 0.02; tilt = clamp(tilt * 0.94 + v * 0.07, -24, 24);
    train.style.transform = `translate3d(${way * at}px,0,0)`; const pull = clamp(Math.abs(v) / 90);
    sway.forEach((e, i) => { e.style.transform = `rotate(${tilt * way * (1 + (i % 3) * 0.12)}deg)`; }); wheels.forEach((e) => { e.style.transform = `rotate(${(at / 37) * (180 / Math.PI) * -way * -1}deg)`; }); links.forEach((e) => { e.style.transform = `scaleX(${1 + pull * 0.55})`; }); cars.forEach((e, i) => { e.style.transform = `translate3d(${-way * pull * (i - 2.5) * 5}px,0,0) skewX(${clamp(v * 0.018, -1.6, 1.6) * -way}deg)`; });
    // The dot rides on the roof of whichever carriage is in front of you.
    let best = 0; centres.forEach((c, i) => { if (Math.abs(c - at - w / 2) < Math.abs(centres[best]! - at - w / 2)) best = i; }); if (seat.parentElement !== cars[best]) { cars[best]!.append(seat); window.dispatchEvent(new Event('belmarra:dot')); }
  };
  let on = false; const see = new IntersectionObserver(([e]) => { if (!!e?.isIntersecting === on) return; on = !on; if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick); }); see.observe(section);
  // Focus inside a carriage brings it into view, so the keyboard can walk the train too.
  return () => { stop(); see.disconnect(); watch.disconnect(); gsap.ticker.remove(tick); cars[0]!.append(seat); for (const e of [train, ...sway, ...wheels, ...links, ...cars]) e.style.transform = ''; };
};
export default mount;
