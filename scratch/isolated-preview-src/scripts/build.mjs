import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Vite otherwise honors NODE_ENV=development from a local .env during a build.
const env = { ...process.env, NODE_ENV: 'production' };
const tsc = fileURLToPath(new URL('../node_modules/typescript/bin/tsc', import.meta.url));
const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
for (const [tool, args] of [[tsc, ['-b']], [tsc, ['-p', 'tsconfig.server.json']], [vite, ['build', '--configLoader', 'runner']]]) {
  const result = spawnSync(process.execPath, [tool, ...args], { stdio: 'inherit', env });
  if (result.error) {
    console.error('Build command could not start:', result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
