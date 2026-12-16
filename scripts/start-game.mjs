import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// npm supplies its CLI path on Windows, macOS and Linux when it runs a script.
if (!['vite', 'three'].every(name => existsSync(new URL('../node_modules/' + name + '/package.json', import.meta.url)))) {
  execFileSync(process.execPath, [process.env.npm_execpath, 'ci', '--no-audit', '--no-fund'], { stdio: 'inherit' });
}
const { createServer } = await import('vite');
const server = await createServer({ server: { host: '127.0.0.1', open: true } });
await server.listen();
server.printUrls();
