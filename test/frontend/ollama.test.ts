import test from 'node:test';
import assert from 'node:assert/strict';
import {rankEvidence} from '../../src/data/ollama.ts';
const fragments = [{id:'tabla',excerpt:'Datos NASA'},{id:'figura',excerpt:'Diagrama'}];
test('el proveedor local solo reordena citas conocidas y conserva el resto',async t=>{
  t.mock.method(globalThis,'fetch',async(url:string,init:RequestInit)=>{
    assert.equal(url,'http://127.0.0.1:11434/api/generate');
    assert.equal(init.redirect,'error');
    return Response.json({response:JSON.stringify({ids:['figura']})});
  });
  assert.deepEqual(await rankEvidence('¿Forma?',fragments),['figura','tabla']);
});
test('una referencia inventada por el proveedor nunca llega al resultado',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({response:'{"ids":["ajeno"]}'}));
  await assert.rejects(rankEvidence('¿Forma?',fragments),/no válidos/);
});
