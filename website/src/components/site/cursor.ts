/** On a mouse, a small mango dot follows the pointer and grows into a ring over anything that can be pressed or dragged. The real cursor stays. */
export function cursor(): () => void {
  const el = document.createElement('div'); el.className = 'cursor-dot'; el.setAttribute('aria-hidden', 'true'); document.body.append(el);
  let x = -100, y = -100, cx = x, cy = y, id = 0, moving = false;
  const step = () => { cx += (x - cx) * 0.3; cy += (y - cy) * 0.3; el.style.transform = `translate(${cx}px, ${cy}px)`; if (Math.abs(x - cx) + Math.abs(y - cy) > 0.2) id = requestAnimationFrame(step); else moving = false; };
  const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; const hit = (e.target as Element | null)?.closest?.('[data-cursor], a, button, summary, input, select, textarea, label'); el.dataset.kind = !hit ? '' : hit.getAttribute('data-cursor') ?? (hit.matches('input, select, textarea') ? 'text' : 'press'); if (!moving) { moving = true; id = requestAnimationFrame(step); } };
  const gone = () => { el.dataset.kind = 'gone'; };
  window.addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', gone);
  return () => { cancelAnimationFrame(id); window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', gone); el.remove(); };
}
