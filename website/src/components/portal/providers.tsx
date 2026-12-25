'use client';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';
import { Toasts } from '@/components/ui/kit';
import { ApiError } from '@/lib/api';
import type { Locale } from '@/config/brand';

export function PortalProviders({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 10_000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } } }));
  return <NextIntlClientProvider locale={locale} timeZone="Africa/Cairo"><QueryClientProvider client={client}>{children}<Toasts /></QueryClientProvider></NextIntlClientProvider>;
}
/** Listens for "something changed" and refreshes what is on screen. Falls back to asking every 15 seconds. */
export function useLive(code?: string): void {
  const client = useQueryClient();
  useEffect(() => {
    let waiting: ReturnType<typeof setTimeout> | undefined, poll: ReturnType<typeof setInterval> | undefined;
    const refresh = (): void => { waiting ??= setTimeout(() => { waiting = undefined; void client.invalidateQueries(); }, 400); };
    const source = new EventSource(code ? `/api/live?code=${code}` : '/api/live');
    source.addEventListener('ready', () => { clearInterval(poll); poll = undefined; });
    source.addEventListener('change', refresh);
    source.onerror = () => { poll ??= setInterval(refresh, 15_000); };
    return () => { source.close(); clearTimeout(waiting); clearInterval(poll); };
  }, [client, code]);
}
