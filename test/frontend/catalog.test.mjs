import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { runsAsExperiments } from '../../src/data/adapter.ts'
import { parseCatalog } from '../../src/data/schema.ts'

const records = async () => runsAsExperiments(parseCatalog(JSON.parse(await readFile(new URL('../../src/data/catalog.v2.json', import.meta.url), 'utf8'))))

test('RF-01 · recuperar cada corrida, su unidad y su fuente publicada', async () => {
  const catalog = await records()
  assert.equal(new Set(catalog.map(r => r.id)).size, catalog.length)
  assert.equal(catalog.length, 6)
  for (const record of catalog) {
    const sources = new Map(record.sources.map(s => [s.id, s]))
    for (const source of sources.values()) {
      assert.match(source.localUrl, /^\/evidence\/[a-z]+\.html$/)
      const html = await readFile(new URL('../../public' + source.localUrl, import.meta.url), 'utf8')
      assert.ok(html.includes(source.url), record.id + ' debe enlazar el PDF original')
      assert.ok(html.includes(record.id.replace('SAFFIRE-', '')), record.id + ' debe figurar en la tabla local')
    }
    for (const item of [...record.conditions, ...record.observations]) {
      const source = sources.get(item.sourceId)
      assert.ok(source, record.id + '/' + item.key)
      assert.match(source.url, /^https:\/\/ntrs\.nasa\.gov\/.*#page=\d+$/)
      assert.ok(source.locator.length && source.excerpt.length)
      assert.ok(item.value === null || (typeof item.value === 'string' && item.value.length > 0))
      assert.equal(typeof item.unit, 'string')
    }
  }
})

test('RF-01 · distinguir el diámetro de una gota de la longitud de una llama', async () => {
  const catalog = await records()
  const [a, b] = ['FLEX-005', 'FLEX-006'].map(id => catalog.find(r => r.id === id))
  const find = (entries, key) => entries.find(e => e.key === key)
  assert.equal(find(a.conditions, 'oxygen').value, find(b.conditions, 'oxygen').value)
  assert.equal(find(a.conditions, 'flow').value, null)
  assert.equal(Number(find(a.observations, 'burnTime').value), 6.34)
  assert.equal(Number(find(b.observations, 'burnTime').value), 9.6)
  assert.equal(find(a.observations, 'extinctionDiameter').unit, 'mm')
  const saffire = catalog.find(r => r.id === 'SAFFIRE-V-2')
  assert.equal(find(saffire.observations, 'steadyLength').unit, 'cm')
  assert.equal(find(saffire.observations, 'burnTime'), undefined)
})
