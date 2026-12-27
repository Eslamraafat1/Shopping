// Next reads .env files by itself; plain scripts do not. Values already in the environment win, then .env.local, then .env.
import { existsSync } from 'node:fs';
for (const f of ['.env.local', '.env']) if (existsSync(f)) process.loadEnvFile(f);
