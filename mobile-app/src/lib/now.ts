import { useEffect, useState } from 'react';

/** The time, kept fresh while a screen is open, so nothing on it goes out of date by itself. */
export function useNow(every = 20_000): number {
  const [now, set] = useState(Date.now);
  useEffect(() => { const i = setInterval(() => set(Date.now()), every); return () => clearInterval(i); }, [every]);
  return now;
}
