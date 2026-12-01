import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ESLint} from 'eslint';

function git(args) {
  const result=spawnSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});
  if (result.status!==0) throw new Error(result.stderr || 'Git no pudo leer el índice');
  return result.stdout;
}
const staged=git(['diff','--cached','--name-only','--diff-filter=ACMR','-z']).split('\0')
  .filter(file=>/\.(?:tsx?|m?js)$/.test(file));
const project=fileURLToPath(new URL('../',import.meta.url));
const lint=new ESLint({cwd:project,overrideConfigFile:fileURLToPath(new URL('../eslint.config.js',import.meta.url))});
let issues=0;
for (const file of staged) {
  const source=git(['show',':'+file]);
  const [result]=await lint.lintText(source,{filePath:fileURLToPath(new URL('../',import.meta.url))+file});
  for(const msg of result.messages) {
    console.error(file+' ('+msg.line+','+msg.column+') '+msg.message);
    issues++;
  }
}
console.log('Hook PYROS · '+staged.length+' archivo(s) del índice · '+issues+' incidencia(s)');
process.exitCode=issues ? 1 : 0;
