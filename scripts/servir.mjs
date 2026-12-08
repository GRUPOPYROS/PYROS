import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const types={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.pdf':'application/pdf','.woff2':'font/woff2','.ttf':'font/ttf','.json':'application/json','.webp':'image/webp','.webm':'video/webm'};

/** Política de contenido de la demo (RNF-07). Solo recursos propios; ningún script en línea.
 * style-src-attr 'unsafe-inline' es necesario por los atributos style de React (anchos de barras) y de index.html.
 * connect-src permite el Ollama opcional en loopback; worker-src y blob: cubren el Web Worker del motor y la descarga del cuaderno. */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self' http://127.0.0.1:11434",
  "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');
export const SECURITY_HEADERS = {
  'content-security-policy': CONTENT_SECURITY_POLICY,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

/** Servidor estático de solo lectura para dist/: GET/HEAD, sin salir de la carpeta. */
export function createDemoServer(rootDir) {
  const root = resolve(rootDir);
  return createServer(async (req, res) => {
    const send = (status, headers = {}, body) => { res.writeHead(status, {...SECURITY_HEADERS, ...headers}); res.end(body); };
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, {Allow: 'GET, HEAD'});
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const path = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!path.startsWith(root + sep)) return send(403);
      const bytes = await readFile(path);
      send(200, {'Content-Type': types[extname(path)] || 'application/octet-stream', 'Content-Length': bytes.length}, req.method === 'HEAD' ? undefined : bytes);
    } catch { send(404, {'Content-Type': 'text/plain; charset=utf-8'}, 'No se encuentra el recurso'); }
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const root = fileURLToPath(new URL('../dist/', import.meta.url));
  try { await stat(resolve(root, 'index.html')); } catch { console.error('Falta dist/index.html. Ejecuta npm run build o abre el artefacto preparado.'); process.exit(1); }
  const server = createDemoServer(root);
  server.on('error', err => { console.error(err.code === 'EADDRINUSE' ? 'El puerto 4173 ya está en uso. Prueba abrir http://127.0.0.1:4173/ o cierra el otro proceso.' : err.message); process.exitCode = 1; });
  server.listen(4173, '127.0.0.1', () => console.log('PYROS · http://127.0.0.1:4173/ · Análisis SI http://127.0.0.1:4173/#centro'));
}
