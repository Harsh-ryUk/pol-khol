// Local stand-in for Vercel: serves public/ and runs api/*.js. Not used in production.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const PORT = process.env.PORT || 3210, root = path.resolve('public');
http.createServer(async (q, s) => {
  const { pathname } = new URL(q.url, 'http://x');
  try {
    if (/^\/api\/[a-z]+$/.test(pathname)) {
      const mod = await import('.' + pathname + '.js'), chunks = [];
      for await (const c of q) chunks.push(c);
      const r = mod[q.method] ? await mod[q.method](new Request('http://localhost' + q.url, { method: q.method, headers: q.headers, body: chunks.length ? Buffer.concat(chunks) : undefined })) : new Response(null, { status: 405 });
      s.writeHead(r.status, Object.fromEntries(r.headers)); return s.end(Buffer.from(await r.arrayBuffer()));
    }
    const file = path.join(root, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
    if (!file.startsWith(root + path.sep)) throw 0;
    const data = await readFile(file);
    s.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(data);
  } catch (e) { s.writeHead(e?.code === 'ENOENT' || e === 0 ? 404 : 500); s.end(); }
}).listen(PORT, '127.0.0.1', () => console.log('http://localhost:' + PORT));
