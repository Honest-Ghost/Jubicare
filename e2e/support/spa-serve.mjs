// Static SPA server for e2e runs: node e2e/support/spa-serve.mjs <dir> <port> (index.html fallback).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
const [, , dir, port] = process.argv;
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png' };
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  for (const p of [join(dir, path), join(dir, 'index.html')]) {
    try { const body = await readFile(p); res.writeHead(200, { 'Content-Type': types[extname(p)] ?? 'application/octet-stream' }); return res.end(body); } catch {}
  }
  res.writeHead(404).end();
}).listen(+port, () => console.log(`serving ${dir} on ${port}`));
