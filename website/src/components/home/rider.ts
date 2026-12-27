/**
 * The visitor's parcel: one dot that crosses the whole page. Every scene offers a seat (`data-dot`);
 * the dot flies to the seat of the section in view and then sits on it exactly, wherever the scene moves it.
 */
export function ride(): () => void {
  const el = document.createElement('div'); el.className = 'rider'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); document.documentElement.dataset.riding = '';
  let id = 0, seat: HTMLElement | null = null, x = 0, y = 0, s = 0, ox = 0, oy = 0, os = 0, from = 0, still = 0;
  const pick = (): HTMLElement | null => { const line = innerHeight * 0.5; for (const sec of document.querySelectorAll<HTMLElement>('[data-station]')) { const r = sec.getBoundingClientRect(); if (r.top <= line && r.bottom > line) return [...sec.querySelectorAll<HTMLElement>('[data-dot]')].find((d) => d.offsetWidth > 0) ?? null; } return null; };
  const frame = (now: number) => {
    const next = pick();
    if (next) {
      const r = next.getBoundingClientRect(), tx = r.left + r.width / 2, ty = r.top + r.height / 2, ts = r.width;
      if (next !== seat) { if (seat) { ox = x - tx; oy = y - ty; os = s - ts; from = now; } seat = next; }
      const t = Math.min(1, (now - from) / 650), k = Math.pow(1 - t, 3), nx = tx + ox * k, ny = ty + oy * k - Math.sin(t * Math.PI) * Math.min(120, Math.abs(ox) * 0.25) * (t < 1 ? 1 : 0), ns = ts + os * k;
      still = Math.abs(nx - x) + Math.abs(ny - y) < 0.1 && t === 1 ? still + 1 : 0; x = nx; y = ny; s = ns;
      el.style.transform = `translate(${x}px, ${y}px) scale(${s / 100})`; el.style.opacity = seat.dataset.dot === 'off' ? '0' : '1';
    } else { el.style.opacity = '0'; still++; }
    id = still > 45 ? 0 : requestAnimationFrame(frame);
  };
  const wake = () => { still = 0; if (!id) id = requestAnimationFrame(frame); };
  const on = ['scroll', 'resize', 'pointermove', 'pointerdown', 'keydown', 'belmarra:dot'] as const; for (const e of on) window.addEventListener(e, wake, { passive: true }); wake();
  return () => { cancelAnimationFrame(id); for (const e of on) window.removeEventListener(e, wake); el.remove(); delete document.documentElement.dataset.riding; };
}
