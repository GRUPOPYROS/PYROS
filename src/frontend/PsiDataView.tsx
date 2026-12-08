/** Vista «Datos PSI» (RF-17, RF-18): inventario de los 12 programas y cobertura verificable desde el manifiesto real.
 * Se carga de forma diferida (Zod y el inventario quedan en su propio fragmento) y funciona sin servidor. */
import { useEffect } from 'react';
import inventoryData from '../../data/psi/inventario.json';
import manifestData from '../../data/psi/manifest.json';
import { coverage, manifestSchema, parseInventory, type Investigation } from '../data/psi/inventory';
import { exportFileName, tableToCsv, tableToJson } from '../data/psi/export';
import type { TableRecord } from '../data/psi/ingest';
import { downloadText } from './download';
import { EvidenceTag } from './EvidenceTag';

const inventory = parseInventory(inventoryData);
const manifest = manifestSchema.parse(manifestData);
const rows = coverage(inventory, manifest);
// RF-45 · Cada tabla se carga solo al pedir su descarga: la vista no crece con los datos.
const tableFiles = import.meta.glob<{tablas: TableRecord[]}>('../../data/psi/tablas/*.json', {import: 'default'});
async function downloadTable(inv: Investigation | undefined, psiId: string, archivo: string, ext: 'csv' | 'json') {
  const t = (await tableFiles[`../../data/psi/tablas/${psiId}.json`]?.())?.tablas.find(x => x.archivo === archivo);
  if (!t) return;
  downloadText(exportFileName(t, ext), ext === 'csv' ? tableToCsv(t) : tableToJson(t, inv), ext === 'csv' ? 'text/csv;charset=utf-8' : 'application/json');
}
function TableDownloads({inv, psiId}: {inv: Investigation | undefined; psiId: string}) {
  const files = manifest.files.filter(f => f.psiId === psiId && f.asset === 'tabla-experimental' && f.parse?.ok);
  if (!files.length) return null;
  return <ul className="table-downloads" aria-label={`Descargar las tablas de ${psiId}`}>{files.map(f => {
    const name = f.path.split('/').at(-1)!.replace(/\.[^.]*$/, '');
    return <li key={f.path}><small>{name}</small> <button className="btn quiet" onClick={() => void downloadTable(inv, psiId, f.path, 'csv')} aria-label={`Descargar ${name} en CSV`}>CSV</button>{' '}
      <button className="btn quiet" onClick={() => void downloadTable(inv, psiId, f.path, 'json')} aria-label={`Descargar ${name} en JSON con su procedencia`}>JSON</button></li>;
  })}</ul>;
}
const STATUS: Record<string, string> = {integrado: 'Integrado', parcial: 'Parcial', pendiente: 'Pendiente', inaccesible: 'Inaccesible', 'requiere-registro': 'Requiere registro'};

export default function PsiDataView({program = ''}: {program?: string}) {
  // Desde el inicio (#datos/FLEX): lleva la vista al programa y le da el foco, sin perder el resto del inventario.
  useEffect(() => {
    const section = program ? document.getElementById('psi-' + program)?.closest('section') : null;
    if (!section) return;
    section.tabIndex = -1;
    section.focus({preventScroll: true});
    section.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }, [program]);
  const invs = new Map(inventory.investigaciones.map(i => [i.psiId, i]));
  const integrated = rows.filter(r => r.estado === 'integrado').length;
  return <main id="main" className="wrap psi-data">
    <div className="page-title"><div><span className="eyebrow"><EvidenceTag kind="DATO PUBLICADO"/> NASA Physical Sciences Informatics · consultado el {inventory.consulta.fecha}</span><h1>Datos PSI</h1>
      <p>{rows.length} programas y {inventory.investigaciones.length} investigaciones del reto. La cobertura se calcula con el manifiesto real de ingesta ({manifest.files.length} {manifest.files.length === 1 ? 'archivo ingerido' : 'archivos ingeridos'}): {integrated} de {rows.length} programas integrados. Lo que falta se marca «pendiente» con su motivo; PYROS no inventa datos.</p></div></div>
    {rows.map(p => <section key={p.programa} className="panel psi-program" aria-labelledby={'psi-' + p.programa}>
      <div className="panel-top"><h2 id={'psi-' + p.programa}>{p.programa} <small>{p.nombre}</small></h2><span className={'status status-' + p.estado}>{STATUS[p.estado]} · {p.integrados}/{p.total} activos</span></div>
      <div className="table-scroll"><table>
        <caption className="sr">Investigaciones PSI de {p.programa}</caption>
        <thead><tr><th>Investigación</th><th>Plataforma</th><th>Tabla experimental</th><th>Datos completos</th><th>Licencia · DOI</th></tr></thead>
        <tbody>{p.investigaciones.map(i => { const inv = invs.get(i.psiId); const [tabla, todo] = [i.activos.find(a => a.tipo === 'tabla-experimental'), i.activos.find(a => a.tipo === 'datos-completos')]; return <tr key={i.psiId}>
          <th scope="row"><a href={`https://psi.nasa.gov/physci/repo/data/investigations/${i.psiId}`} target="_blank" rel="noreferrer">{i.psiId}</a><br/><small>{i.titulo}</small></th>
          <td>{inv?.plataforma ?? <span className="missing">no reportado</span>}</td>
          <td>{tabla ? <><span className={'status status-' + tabla.estado}>{STATUS[tabla.estado]}</span><br/><small>{tabla.motivo}</small><TableDownloads inv={inv} psiId={i.psiId}/></> : <span className="missing">PSI no muestra tabla</span>}</td>
          <td>{todo && <><span className={'status status-' + todo.estado}>{STATUS[todo.estado]}</span><br/><small>{todo.motivo}</small></>}</td>
          <td>{i.licencia ?? <span className="missing">no reportado</span>}<br/><a href={`https://doi.org/${i.doi}`} target="_blank" rel="noreferrer"><small>{i.doi}</small></a></td>
        </tr>; })}</tbody>
      </table></div>
    </section>)}
    <p className="body-note">Para integrar una tabla: descarga «Experimental table» de la página PSI en <code>data/psi/raw/PSI-N/</code> y ejecuta <code>npm run psi:ingest</code>. El manifiesto y las tablas resultantes se versionan; los volúmenes de GB o TB no.</p>
  </main>;
}
