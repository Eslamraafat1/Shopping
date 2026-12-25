import { useQueryClient } from '@tanstack/react-query';
import { fetch as streamingFetch } from 'expo/fetch';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { authHeaders } from './api';
import { API_URL } from './env';

/**
 * The stream only says "something changed"; the screens then ask the API again. It runs while the
 * app is open and closes with it. Screens also poll, so nothing depends on it.
 */
export function useLive(on: boolean, code?: string): void {
  const client = useQueryClient();
  useEffect(() => {
    if (!on) return;
    const url = `${API_URL}/api/live${code ? `?code=${code}` : ''}`;
    let timer: ReturnType<typeof setTimeout> | undefined, stop: AbortController | undefined, over = false;
    const changed = (): void => { void client.invalidateQueries(); };
    if (Platform.OS === 'web') {
      const source = new EventSource(url);
      source.addEventListener('change', changed);
      return () => source.close();
    }
    const open = async (): Promise<void> => {
      if (over || AppState.currentState !== 'active') return;
      stop?.abort(); stop = new AbortController();
      try {
        const res = await streamingFetch(url, { headers: { ...(await authHeaders()), accept: 'text/event-stream' }, signal: stop.signal });
        const reader = res.ok ? res.body?.getReader() : undefined, text = new TextDecoder();
        for (let part = await reader?.read(); part && !part.done; part = await reader!.read()) if (text.decode(part.value, { stream: true }).includes('event: change')) changed();
      } catch { /* no network, or closed on purpose */ }
      if (!over && AppState.currentState === 'active') { clearTimeout(timer); timer = setTimeout(() => void open(), 8000); }
    };
    void open();
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') { changed(); void open(); } else { clearTimeout(timer); stop?.abort(); } });
    return () => { over = true; clearTimeout(timer); stop?.abort(); app.remove(); };
  }, [client, on, code]);
}
