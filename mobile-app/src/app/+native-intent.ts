import { appPath } from '@/lib/links';

/** Links from the website, a scanned label or a message open the matching screen. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string { try { return appPath(path); } catch { return '/'; } }
