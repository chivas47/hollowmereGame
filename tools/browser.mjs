// What a tool that plays the real game in a browser needs: Playwright's Chromium, the game served over HTTP, and its
// command line arguments.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { createRequire } from 'node:module';

export const ROOT = resolve(new URL('..', import.meta.url).pathname);
export const arg = (name, dflt) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? dflt : process.argv[i + 1]; };

// Playwright: from the project if installed, else the globally installed copy.
let found;
try { found = await import('playwright'); }
catch { found = createRequire(join(process.execPath, '../../lib/node_modules/'))('playwright'); }
export const { chromium } = found;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
// Serves the game on a free port of this machine: { base, close }.
export async function serve(root = ROOT) {
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, ''), file = path.endsWith('/') ? `${path}index.html` : path;
    try { const body = await readFile(join(root, file)); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } };
}
