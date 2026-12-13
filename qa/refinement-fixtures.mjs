import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary', '.xml': 'application/xml', '.txt': 'text/plain' };

export async function isolate(context, url, outDir, files, external = route => route.fulfill({ status: 204 })) {
  const root = resolve(outDir);
  await context.route(resource => /^https?:$/.test(resource.protocol), async route => {
    const request = new URL(route.request().url());
    if (request.origin !== url.origin) return external(route, request);
    if (!files) return route.continue();
    if (!request.pathname.startsWith(url.pathname)) return route.fulfill({ status: 404 });
    const relative = decodeURIComponent(request.pathname.slice(url.pathname.length));
    const file = resolve(root, relative || 'index.html');
    const body = file.startsWith(root + sep) && await readFile(file).catch(() => null);
    if (!body) return route.fulfill({ status: 404 });
    const contentType = mime[extname(file)] ?? 'application/octet-stream';
    const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? '');
    if (!range) return route.fulfill({ body, contentType });
    const start = Number(range[1]);
    const end = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
    return route.fulfill({ status: 206, contentType, body: body.subarray(start, end + 1),
      headers: { 'content-range': `bytes ${start}-${end}/${body.length}`, 'accept-ranges': 'bytes' } });
  });
}
