// TIDEBOUND LEDGER — tiny static server for local play: node serve.ts -> http://localhost:8080
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = join(dirname(fileURLToPath(import.meta.url)), 'game');
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

createServer((req, res) => {
  const path = normalize(join(gameDir, (req.url || '/').split('?')[0] === '/' ? 'index.html' : (req.url || '/').split('?')[0]));
  if (!path.startsWith(gameDir) || !existsSync(path)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
}).listen(8080, () => console.log('TIDEBOUND LEDGER at http://localhost:8080'));
