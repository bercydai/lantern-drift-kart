// Minimal local static HTTP server for playing Lantern Drift offline (Node 22, stdlib only).
// Run `node serve.ts` and open http://localhost:8080 in desktop Chrome.

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_ROOT = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const cliArgs = process.argv.slice(2);
const portFlag = cliArgs.indexOf('--port');
const parsedPort = portFlag === -1 ? 8080 : Number(cliArgs[portFlag + 1]);
const LISTEN_PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort < 65536 ? parsedPort : 8080;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer((req, res) => {
  const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
  let relPath: string;
  try {
    relPath = decodeURIComponent(reqUrl.pathname);
  } catch {
    res.writeHead(400).end('Bad Request');
    return;
  }
  if (relPath.endsWith('/')) relPath += 'index.html';
  const target = resolve(join(GAME_ROOT, normalize(relPath)));
  if (target !== GAME_ROOT && !target.startsWith(GAME_ROOT + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  let fileSize = 0;
  try {
    const stat = statSync(target);
    if (!stat.isFile()) throw new Error('Not a regular file');
    fileSize = stat.size;
  } catch {
    res.writeHead(404).end('Not Found');
    return;
  }
  const mime = CONTENT_TYPES[extname(target).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, {
    'content-type': mime,
    'content-length': fileSize,
    'cache-control': 'no-store',
  });
  createReadStream(target).pipe(res);
});

server.listen(LISTEN_PORT, '127.0.0.1', () => {
  console.log(`Lantern Drift game/ serving at http://127.0.0.1:${LISTEN_PORT}`);
});
