import {mkdirSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

function tests(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry => {
    const file = join(dir,entry.name);
    if (entry.isDirectory()) return entry.name==='e2e' ? [] : tests(file);
    return /\.test\.(?:[cm]?js|tsx?)$/.test(file) ? [file] : [];
  });
}
const files=tests('test').sort();
if (!files.length) throw new Error('No se encontraron pruebas unitarias ni de integración');
const coverage=[];
if (process.argv.includes('--coverage')) {
  mkdirSync('coverage', {recursive:true});
  // Umbrales mínimos (RNF-03): la CI falla si la cobertura de líneas, ramas o funciones cae por debajo.
  coverage.push('--experimental-test-coverage','--test-coverage-include=src/**',
    '--test-coverage-lines=90','--test-coverage-branches=80','--test-coverage-functions=85',
    '--test-reporter=tap','--test-reporter-destination=stdout',
    '--test-reporter=lcov','--test-reporter-destination=coverage/lcov.info');
}
const result=spawnSync(process.execPath,['--experimental-strip-types','--test',...coverage,...files],{stdio:'inherit'});
process.exitCode=result.status ?? 1;
