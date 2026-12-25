import type { Mount } from '../live';
import { gsap, progress } from '../stage';

/** Scrolling drives the train. Fast, the wall smears and the picture runs; slow, every word is still. */
const mount: Mount = (section, { rtl }) => {
  const stage = section.querySelector<HTMLElement>('.stage')!, wall = section.querySelector<HTMLElement>('[data-wall]')!, zoe = section.querySelector<HTMLElement>('[data-zoe]')!, straps = [...section.querySelectorAll<HTMLElement>('[data-strap]')], way = rtl ? 1 : -1; let far = 0; const s = { x: 0, v: 0 };
  const size = () => { far = Math.max(0, wall.scrollWidth - stage.clientWidth); };
  size(); const watch = new ResizeObserver(size); watch.observe(wall); watch.observe(stage);
  const set = gsap.quickSetter(wall, 'x', 'px'); let was = 0;
  const stop = progress(section, (p) => { s.x = p * far; });
  const tick = () => { const now = s.x, v = now - was; was += v * 0.35; const d = now - was; set(way * was); s.v += (d - s.v) * 0.2; const k = Math.min(1, Math.max(0, (Math.abs(s.v) - 60) / 320)); wall.style.filter = k > 0.02 ? `blur(${(k * 7).toFixed(1)}px)` : ''; const frame = ((Math.floor(was / 58) % 12) + 12) % 12; zoe.style.backgroundPositionX = `${(frame / 11) * 100}%`; const tilt = Math.max(-26, Math.min(26, s.v * 0.12 * way)); for (const e of straps) e.style.transform = `rotate(${tilt}deg)`; };
  let on = false; const see = new IntersectionObserver(([e]) => { if (!!e?.isIntersecting === on) return; on = !on; if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick); }); see.observe(section);
  return () => { stop(); see.disconnect(); watch.disconnect(); gsap.ticker.remove(tick); for (const n of [wall, zoe, ...straps]) n.style.transform = n.style.filter = ''; };
};
export default mount;
