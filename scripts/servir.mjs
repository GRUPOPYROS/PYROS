import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.pdf':'application/pdf','.woff2':'font/woff2','.ttf':'font/ttf','.json':'application/json','.webp':'image/webp'};
try { await stat(resolve(root,'index.html')); } catch { console.error('Falta dist/index.html. Ejecuta npm run build o abre el artefacto preparado.');process.exit(1); }
const server=createServer(async(req,res)=>{
  try {
    if(req.method!=='GET' && req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const path=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!path.startsWith(resolve(root)+sep)){res.writeHead(403).end();return;}
    const bytes=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Length':bytes.length,'Referrer-Policy':'no-referrer'});
    res.end(req.method==='HEAD'?undefined:bytes);
  } catch {res.writeHead(404).end('No se encuentra el recurso');}
});
server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'El puerto 4173 ya está en uso. Prueba abrir http://127.0.0.1:4173/ o cierra el otro proceso.':err.message);process.exitCode=1;});
server.listen(4173,'127.0.0.1',()=>console.log('PYROS · http://127.0.0.1:4173/ · Modo jurado http://127.0.0.1:4173/#jurado'));
