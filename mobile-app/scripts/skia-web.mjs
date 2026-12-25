/** The browser build of Skia needs its WebAssembly file next to the page. Phones do not use it. */
import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(`${root}public`, { recursive: true });
copyFileSync(`${root}node_modules/canvaskit-wasm/bin/full/canvaskit.wasm`, `${root}public/canvaskit.wasm`);
