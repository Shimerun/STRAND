import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const base = fileURLToPath(new URL('.', import.meta.url));
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css', '.webp':'image/webp', '.avif':'image/avif', '.jpg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.glb':'model/gltf-binary', '.xml':'application/xml', '.txt':'text/plain' };
const cache = new Map();
for (const [folder, port] of [['before',4420], ['before-form',4421], ['trial',4422], ['after',4423], ['after-form',4424], ['pages',4425], ['variant-b',4426], ['variant-c',4427], ['variant-d',4428], ['variant-e',4429], ['variant-f',4430], ['trial-form',4431], ['profile',4432]]) {
  const root = resolve(base, folder);
  createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
    try {
      if (!file.startsWith(root + sep)) throw Error('outside root');
      const key = file;
      const info = await stat(file);
      const ext = extname(file);
      const mimeType = mime[ext] || 'application/octet-stream';
      let entry = cache.get(key);
      if (!entry || entry.mtime !== info.mtimeMs) {
        const data = await readFile(file);
        entry = { data, compressed: /^(text\/|application\/xml|image\/svg)/.test(mimeType) ? gzipSync(data) : null, mtime: info.mtimeMs };
        cache.set(key, entry);
      }
      const zipped = entry.compressed && req.headers['accept-encoding']?.includes('gzip');
      const data = zipped ? entry.compressed : entry.data;
      res.setHeader('content-type', mimeType);
      res.setHeader('cache-control', ext === '.html' ? 'no-cache' : 'public,max-age=600');
      res.setHeader('content-length', data.length);
      res.setHeader('vary', 'accept-encoding');
      if (zipped) res.setHeader('content-encoding', 'gzip');
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  }).listen(port, '127.0.0.1', () => console.log(folder, port));
}

