/**
 * The icon law: people move as lines, parcels move as dots. Every icon is one stroke
 * system with a single filled dot. 24 px grid, 2.25 px stroke.
 */
const icons = {
  home: ['M4 11 12 4l8 7M6 10v10h12V10', 12, 15], add: ['M12 4v16M4 12h16', 19, 5], parcel: ['M4 8l8-4 8 4v8l-8 4-8-4ZM4 8l8 4 8-4M12 12v8', 16, 14], list: ['M4 6h10M4 12h16M4 18h12', 19, 6], line: ['M4 18h4c5 0 3-12 8-12h4', 12, 12],
  network: ['M5 6h6l3 6h5M5 18h6l3-6', 5, 12], wallet: ['M4 7h14a2 2 0 0 1 2 2v9H6a2 2 0 0 1-2-2ZM4 7l11-3v3', 16, 13], brush: ['M20 4 10 14M10 14c-4-1-4 4-6 6 5 0 8-2 6-6Z', 18, 17], clock: ['M12 3a9 9 0 1 0 9 9M12 7v5l3 2', 19, 6], team: ['M3 20c0-8 12-8 12 0M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M17 20c0-3 4-3 4 0', 18, 13],
  code: ['M8 7l-5 5 5 5M16 7l5 5-5 5', 12, 12], settings: ['M4 7h7M17 7h3M4 17h3M13 17h7', 14, 7], chart: ['M4 4v16h16M8 16l4-5 3 2 5-7', 20, 6], shield: ['M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6Z', 12, 11], seal: ['M12 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M9 16l-2 5 5-2 5 2-2-5', 12, 10],
  alert: ['M12 4 3 20h18ZM12 10v4', 12, 17], check: ['M4 13l5 5L20 7', 4, 6], close: ['M6 6l12 12M18 6 6 18', 12, 4], search: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 20 20', 10.5, 10.5], menu: ['M4 7h16M4 12h10M4 17h16', 18, 12], arrow: ['M4 12h15M13 6l6 6-6 6', 4, 6],
  phone: ['M7 3h10v18H7ZM10 6h4', 12, 17.5], message: ['M4 5h16v11h-9l-5 4v-4H4Z', 12, 10.5], bell: ['M6 17V11a6 6 0 0 1 12 0v6l2 1H4Z', 12, 21], pin: ['M12 21c-5-6-7-8-7-11a7 7 0 0 1 14 0c0 3-2 5-7 11Z', 12, 10], calendar: ['M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4', 15, 15], user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-8 16-8 16 0', 12, 18],
  out: ['M10 4H4v16h6M9 12h11M16 8l4 4-4 4', 10, 8], sun: ['M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 2v2M12 20v2M2 12h2M20 12h2', 19, 5], moon: ['M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10Z', 17, 6], globe: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18', 16, 8], download: ['M12 3v12M7 10l5 5 5-5M4 20h16', 19, 16],
  upload: ['M12 16V4M7 9l5-5 5 5M4 20h16', 19, 16], copy: ['M8 8h12v12H8ZM16 8V4H4v12h4', 14, 14], refund: ['M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-4', 18, 6], scan: ['M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16', 12, 8], shop: ['M4 9l2-5h12l2 5M5 9v11h14V9M4 9h16M10 20v-6h4v6', 16.5, 13], star: ['M12 3l3 6 6 1-4.5 4.5L18 21l-6-3-6 3 1.5-6.5L3 10l6-1Z', 12, 12.5],
  map: ['M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14', 6, 11], play: ['M7 4l12 8-12 8Z', 11, 12], pause: ['M8 5v14M16 5v14', 12, 12], sound: ['M4 10v4h4l5 4V6L8 10ZM17 8c2 2 2 6 0 8', 21, 12], lock: ['M6 11h12v9H6ZM8 11V8a4 4 0 0 1 8 0v3', 12, 15.5], print: ['M7 9V4h10v5M5 9h14v7h-3v4H8v-4H5Z', 16, 12], filter: ['M4 6h16l-6 7v6l-4-2v-4Z', 19, 18], ticket: ['M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4Z', 14, 12], camera: ['M4 8h4l2-3h4l2 3h4v11H4ZM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', 17.5, 11],
} as const satisfies Record<string, readonly [string, number, number]>;
export type IconName = keyof typeof icons;
const mirrored: readonly string[] = ['arrow', 'out', 'refund', 'line', 'network', 'list', 'message', 'play'];

export function Icon({ name, className = 'size-5', dot = 'currentColor' }: { name: IconName; className?: string; dot?: string }) {
  const [d, x, y] = icons[name];
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${mirrored.includes(name) ? 'rtl:-scale-x-100' : ''} ${className}`} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} /><circle cx={x} cy={y} r="2" fill={dot} stroke="none" />
    </svg>
  );
}
export const iconNames = Object.keys(icons) as IconName[];
