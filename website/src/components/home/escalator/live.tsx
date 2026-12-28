import { canDraw3D } from '@/lib/motion';
import type { Mount } from '../live';
import { progress, span } from '../stage';

const mount: Mount = async (section, { rtl }) => {
  const levels = () => [...section.querySelectorAll<HTMLElement>('[data-level]')], down = section.querySelector<HTMLElement>('[data-down]')!, view = section.querySelector<HTMLElement>('[data-view]')!, state = { at: 0, lost: 0 }; let was = 0, back = 0, timer = 0;
  const stop = progress(section, (p, s) => {
    const all = levels(), n = all.length; state.at = span(p, 0.02, 0.96) * (n - 1); const now = Math.round(state.at);
    // The wipe runs on time, not on scroll, so stopping between two levels never leaves half a table on screen.
    all.forEach((e, i) => { e.style.transition = 'clip-path .35s cubic-bezier(.3,0,.2,1), visibility .35s'; e.style.clipPath = i < now ? 'inset(0 0 100% 0)' : i > now ? 'inset(100% 0 0 0)' : 'inset(0)'; e.style.visibility = i === now ? 'visible' : 'hidden'; e.style.marginInlineStart = '0'; });
    if (p < was - 0.0005) { back += was - p; if (back > 0.05 && p > 0.02) { down.style.visibility = 'visible'; state.lost = 1; } } else if (p > was) { back = 0; down.style.visibility = ''; state.lost = 0; } was = p; if (!s.isActive) { down.style.visibility = ''; state.lost = 0; }
    clearTimeout(timer); timer = window.setTimeout(() => { state.lost = 0; }, 900);
  });
  let end: (() => void) | undefined, dead = false; if (canDraw3D()) void import('./world').then((m) => { if (!dead) end = m.open(view, state, rtl); }); else view.classList.add('stairs');
  return () => { dead = true; clearTimeout(timer); stop(); end?.(); view.classList.remove('stairs'); down.removeAttribute('style'); for (const e of levels()) { e.style.transition = e.style.clipPath = e.style.visibility = ''; } };
};
export default mount;
