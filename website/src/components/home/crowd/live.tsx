import { canDraw3D } from '@/lib/motion';
import type { Mount } from '../live';
import { ease, progress, span } from '../stage';

/** The still is the first frame. Live 3D fades in over it when the device can carry it; on phones only after the first touch or scroll. */
const mount: Mount = async (section) => {
  const text = section.querySelector<HTMLElement>('[data-sign]'), notes = [...section.querySelectorAll<HTMLElement>('[data-note]')], box = section.querySelector<HTMLElement>('[data-canvas]'), still = section.querySelector<HTMLElement>('[data-still]'), state = { p: 0 };
  const stop = progress(section, (p) => {
    state.p = p; const out = ease(span(p, 0.04, 0.3));
    if (text) { text.style.transform = `translateY(${out * 115}%)`; text.style.visibility = out > 0.99 ? 'hidden' : ''; }
    notes.forEach((n, i) => { const a = 0.32 + i * 0.22, on = ease(span(p, a, a + 0.07)) * (i === notes.length - 1 ? 1 : 1 - ease(span(p, a + 0.16, a + 0.21))); n.style.clipPath = `inset(${(1 - on) * 100}% 0 0 0)`; n.style.visibility = on < 0.01 ? 'hidden' : 'visible'; });
    if (still && !box?.dataset.ready) still.style.transform = `scale(${1 + p * 0.9})`;
  });
  let end: (() => void) | undefined, dead = false;
  if (box && canDraw3D()) {
    const start = () => { for (const e of ['scroll', 'pointerdown', 'touchstart'] as const) window.removeEventListener(e, start); void import('./world').then((m) => { if (!dead) end = m.open(box, state, section); }); };
    if (matchMedia('(pointer: coarse)').matches) for (const e of ['scroll', 'pointerdown', 'touchstart'] as const) window.addEventListener(e, start, { passive: true, once: true });
    else setTimeout(() => { if (!dead) start(); }, 900);
  }
  return () => { dead = true; stop(); end?.(); for (const n of [text, still, ...notes]) n?.removeAttribute('style'); };
};
export default mount;
