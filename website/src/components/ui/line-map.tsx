'use client';
import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import type { GeoJSONSource, Map as Maplibre, Marker } from 'maplibre-gl';
import { still } from '@/lib/motion';
import type { Feature } from 'geojson';
import { calm } from '@/lib/motion';
import { useT } from '@/lib/t';

export interface MapPoint { id: string; lat: number; lng: number; name: string; kind?: 'ring' | 'dot' | 'shop' }
/** A real street map with our own line drawn on it. The tiles come from OpenFreeMap and need no key. */
export default function LineMap({ line, points, colour = '#ffa91f', className = '', onPick, label }: { line: { lat: number; lng: number }[]; points: MapPoint[]; colour?: string; className?: string; onPick?: (id: string) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<Maplibre | null>(null), marks = useRef<Marker[]>([]), raf = useRef(0), { l } = useT(), { resolvedTheme } = useTheme(), dark = resolvedTheme === 'dark', data = useRef({ line, points, colour, onPick });
  useEffect(() => { data.current = { line, points, colour, onPick }; });
  const draw = useRef<(() => void) | null>(null);
  useEffect(() => {
    let dead = false; const el = box.current; if (!el) return;
    void Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css'), still()]).then(([g]) => {
      if (dead) return;
      g.setWorkerUrl('/vendor/map-worker.mjs');
      const m = new g.Map({ container: el, style: `https://tiles.openfreemap.org/styles/${dark ? 'dark' : 'positron'}`, center: [31.24, 30.05], zoom: 10.2, attributionControl: { compact: true }, cooperativeGestures: true, dragRotate: false, pitchWithRotate: false, touchPitch: false, locale: l === 'ar' ? { 'CooperativeGesturesHandler.WindowsHelpText': 'دوس Ctrl مع عجلة الماوس عشان تكبّر الخريطة', 'CooperativeGesturesHandler.MacHelpText': 'دوس ⌘ مع التمرير عشان تكبّر الخريطة', 'CooperativeGesturesHandler.MobileHelpText': 'حرّك الخريطة بصباعين' } : {} }); map.current = m;
      if (g.getRTLTextPluginStatus() === 'unavailable') void g.setRTLTextPlugin('/vendor/rtl-text.js', true).catch(() => undefined);
      m.setMissingStyleImageResolver((id) => { if (!m.hasImage(id)) m.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) }); });
      draw.current = () => {
        if (!m.isStyleLoaded()) return; const { line: pts, points: ps, colour: c, onPick: pick } = data.current, co = pts.map((p) => [p.lng, p.lat] as [number, number]);
        const shape = (n: number): Feature => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: co.length < 2 ? [] : part(co, n) } });
        if (!m.getSource('line')) { m.addSource('line', { type: 'geojson', data: shape(0) }); m.addLayer({ id: 'line-edge', type: 'line', source: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#2b0f25', 'line-width': 15 } }); m.addLayer({ id: 'line', type: 'line', source: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c, 'line-width': 9 } }); }
        m.setPaintProperty('line', 'line-color', c); cancelAnimationFrame(raf.current); const src = m.getSource('line') as GeoJSONSource;
        if (calm() || co.length < 2) src.setData(shape(1)); else { const t0 = performance.now(), step = (t: number) => { const k = Math.min(1, (t - t0) / 1100); src.setData(shape(1 - Math.pow(1 - k, 3))); if (k < 1) raf.current = requestAnimationFrame(step); }; raf.current = requestAnimationFrame(step); }
        for (const x of marks.current) x.remove(); marks.current = ps.map((p) => { const b = document.createElement(pick ? 'button' : 'span'); b.className = `map-mark map-${p.kind ?? 'dot'}`; if (pick) { (b as HTMLButtonElement).type = 'button'; b.setAttribute('aria-label', p.name); b.addEventListener('click', () => pick(p.id)); } b.title = p.name; return new g.Marker({ element: b }).setLngLat([p.lng, p.lat]).addTo(m); });
        const all = co.length ? co : ps.map((p) => [p.lng, p.lat] as [number, number]); if (all.length > 1) { const b = all.reduce((q, x) => q.extend(x), new g.LngLatBounds(all[0]!, all[0]!)); m.fitBounds(b, { padding: { top: 60, bottom: 60, left: 50, right: 50 }, duration: calm() ? 0 : 900, maxZoom: 13.5 }); }
      };
      m.on('load', () => draw.current?.()); m.on('styledata', () => { if (!m.getSource('line')) draw.current?.(); });
    });
    return () => { dead = true; cancelAnimationFrame(raf.current); marks.current = []; map.current?.remove(); map.current = null; draw.current = null; };
  }, [dark, l]);
  const key = JSON.stringify([line, points, colour]); useEffect(() => { draw.current?.(); }, [key]);
  return <div ref={box} role="region" aria-label={label} data-own-scroll className={`line-map ${className}`} />;
}
function part(c: [number, number][], k: number): [number, number][] {
  const d = c.slice(1).map((p, i) => Math.hypot(p[0] - c[i]![0], p[1] - c[i]![1])); let left = d.reduce((a, b) => a + b, 0) * k; const out = [c[0]!];
  for (let i = 0; i < d.length; i++) { const a = c[i]!, b = c[i + 1]!; if (left >= d[i]!) { out.push(b); left -= d[i]!; } else { const f = left / (d[i]! || 1); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); break; } }
  return out.length > 1 ? out : [c[0]!, c[0]!];
}
