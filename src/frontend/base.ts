/** RNF-18 · Prefija una ruta de `public/` con la base del build (`/` en local, `/PYROS/` en GitHub Pages). Las URL absolutas no cambian. */
export function withBase(path: string, base: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return path;
  return base.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '');
}
