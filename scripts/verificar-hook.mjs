import {mkdtempSync,mkdirSync,writeFileSync,cpSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const project=fileURLToPath(new URL('../',import.meta.url));
const dir=mkdtempSync(join(tmpdir(),'pyros-hook-'));
function git(args,expected=0) {
  const result=spawnSync('git',args,{cwd:dir,encoding:'utf8'});
  if(result.status!==expected) throw new Error('Estado inesperado: '+result.status+' '+result.stderr);
  return result.stdout+result.stderr;
}
try {
  git(['init','-q']); git(['config','user.name','Prueba local']); git(['config','user.email','fixture@example.invalid']);
  cpSync(join(project,'.githooks'),join(dir,'.githooks'),{recursive:true});
  git(['config','core.hooksPath','.githooks']);
  mkdirSync(join(dir,'scripts')); writeFileSync(join(dir,'scripts','quality.mjs'),'import '+JSON.stringify(new URL('./quality.mjs',import.meta.url).href));
  writeFileSync(join(dir,'caso.mjs'),'const = ;'); git(['add','caso.mjs']);
  const red=git(['commit','-m','fixture'],1);
  if(!red.includes('Hook PYROS')) throw new Error(red);
  console.log('Defecto bloqueado por pre-commit\n'+red.trim());
  writeFileSync(join(dir,'caso.mjs'),'export const respuesta = 42;'); git(['add','caso.mjs']);
  console.log('Corrección admitida\n'+git(['commit','-m','fixture']).trim());
} finally { rmSync(dir,{recursive:true,force:true}); }
