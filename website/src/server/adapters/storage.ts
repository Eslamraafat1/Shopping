import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

export type FileStore = { put: (key: string, data: Uint8Array) => Promise<void>; get: (key: string) => Promise<Buffer | null>; remove: (key: string) => Promise<void> };

const root = (): string => resolve(process.env.UPLOAD_DIR ?? '.uploads');
function pathOf(key: string): string {
  const path = resolve(root(), key);
  if (!/^[\w/.-]+$/.test(key) || !path.startsWith(root() + sep)) throw new Error('Invalid storage key');
  return path;
}
/** Private files on the server's own disk, outside `public`. */
const disk: FileStore = {
  async put(key, data) { const p = pathOf(key); await mkdir(dirname(p), { recursive: true }); await writeFile(p, data); },
  async get(key) { try { return await readFile(pathOf(key)); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; } },
  async remove(key) { await rm(pathOf(key), { force: true }); },
};
let override: FileStore | null = null;
export const useStore = (s: FileStore | null): void => { override = s; };
export const store = (): FileStore => override ?? disk;
