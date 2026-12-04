import { cpSync, existsSync, rmSync } from 'fs';

/** Con Root Directory en la raíz del repo, Vercel busca /api; la copia sale de client/api. */
if (!existsSync('client/api/slots.js')) {
  process.exit(0);
}

rmSync('api', { recursive: true, force: true });
rmSync('lib', { recursive: true, force: true });
cpSync('client/api', 'api', { recursive: true });
cpSync('client/lib', 'lib', { recursive: true });