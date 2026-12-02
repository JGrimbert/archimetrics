// AM-13 / D-127 : le moteur documentaire est isolé. Aucun module de `src/documents` n'importe `src/metrics` ; les
// contrats n'importent que des modules voisins (ni npm, ni reste d'ArchiMetrics).

import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const DOCUMENTS = join(ROOT, 'src', 'documents')
const CONTRATS = join(DOCUMENTS, 'contrats')
const METRICS = join(ROOT, 'src', 'metrics')

const IMPORT = /(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|^\s*import\s*['"]([^'"]+)['"]/gm

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : /\.(m?js|ts)$/.test(e.name) ? [join(dir, e.name)] : [],
  )
}

/** Les spécificateurs importés par un fichier, résolus en chemin absolu s'ils sont relatifs. */
function imports(file) {
  const out = []
  for (const m of readFileSync(file, 'utf8').matchAll(IMPORT)) {
    const spec = m[1] ?? m[2] ?? m[3]
    out.push({ spec, path: spec.startsWith('.') ? resolve(dirname(file), spec) : null })
  }
  return out
}

const inside = (path, dir) => path === dir || path.startsWith(dir + sep)

test('l’extracteur d’imports reconnaît les formes statiques, dynamiques et de réexport', () => {
  const sample = "import a from '../metrics/x.mjs'\nexport { b } from './b.mjs'\nconst c = await import('../c.mjs')\nimport '../d.mjs'\n"
  const specs = [...sample.matchAll(IMPORT)].map((m) => m[1] ?? m[2] ?? m[3])
  assert.deepEqual(specs, ['../metrics/x.mjs', './b.mjs', '../c.mjs', '../d.mjs'])
})

test('aucun import de src/metrics dans src/documents', () => {
  const files = walk(DOCUMENTS)
  assert.ok(files.length > 0)
  for (const f of files) {
    for (const { spec, path } of imports(f)) {
      assert.ok(!(path && inside(path, METRICS)), `${relative(ROOT, f)} importe ${spec}`)
      assert.doesNotMatch(spec, /(^|\/)metrics\//, `${relative(ROOT, f)} importe ${spec}`)
    }
  }
})

test('les contrats n’importent que des modules de src/documents/contrats', () => {
  for (const f of walk(CONTRATS)) {
    for (const { spec, path } of imports(f)) {
      assert.ok(path && inside(path, CONTRATS), `${relative(ROOT, f)} importe ${spec}`)
    }
  }
})
