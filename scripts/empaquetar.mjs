import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
// La carpeta lleva la versión mayor y menor de package.json: build/pyros-v2.0/.
const {version} = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const release = 'v' + version.split('.').slice(0, 2).join('.');
const output = join(root, 'build', 'pyros-' + release);
await readFile(join(root, 'dist', 'index.html'));
await mkdir(join(output, 'scripts'), {recursive: true});
await rm(join(output, 'dist'), {recursive: true, force: true});
await cp(join(root, 'dist'), join(output, 'dist'), {recursive: true});
await cp(join(root, 'scripts', 'servir.mjs'), join(output, 'scripts', 'servir.mjs'));
await cp(join(root, 'LICENSE'), join(output, 'LICENSE'));
const sources = await readFile(join(root, 'docs', 'fuentes-nasa.md'), 'utf8');
await writeFile(join(output, 'FUENTES.md'), sources.replaceAll('../public/', 'dist/'));
await writeFile(join(output, 'ABRIR-PYROS.cmd'), [
  '@echo off',
  'cd /d "%~dp0"',
  'where node >nul 2>nul || (echo Para abrir PYROS, instala Node.js 22.17 o superior. & pause & exit /b 1)',
  'echo Abre http://127.0.0.1:4173/ en tu navegador.',
  'node scripts\\servir.mjs',
  'pause',
  ''
].join('\r\n'));
await writeFile(join(output, 'LEEME.txt'), [
  `PYROS ${release} | Demo estática sin servidor`,
  'Descomprime la carpeta completa. Con Node.js 22.17 o superior instalado, abre ABRIR-PYROS.cmd en Windows.',
  'En macOS o Linux, desde la carpeta extraída ejecuta: node scripts/servir.mjs',
  'Abre http://127.0.0.1:4173/ en tu navegador: empieza en el inicio con el carrusel de programas. Mantén abierta la consola mientras presentas.',
  'Pulsa Analizar evidencia para ver el resumen con fuentes, Explorar investigaciones para los ensayos y Abrir simulador para las dos cámaras. Enlace directo al análisis: http://127.0.0.1:4173/#centro',
  'AI Scientist con memoria, la cuenta de Google y la cuota necesitan el servidor de PYROS (ver README); sin él, la app usa la recuperación local.',
  'Puedes trabajar sin conexión. El cuaderno se conserva en este navegador al volver al mismo origen.',
  'Las fichas locales se abren desde las citas. La tabla FLEX y la fotografía NASA están dentro de dist/.',
  ''
].join('\n'));
console.log(output);
