import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { compare } from '../src/baseline.mjs'
import { DEFAULTS } from '../src/config.mjs'
import { diffMetrics } from '../src/diff.mjs'
import { organisationMetrics } from '../src/metrics/organisation.mjs'

// Un arbre factice : { chemin: octets } ; chaque fichier est rempli de `x` (un octet par caractère).
function tree(sizes) {
  const root = mkdtempSync(join(tmpdir(), 'archimetrics-test-org-'))
  for (const [rel, n] of Object.entries(sizes)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true })
    writeFileSync(join(root, rel), 'x'.repeat(n))
  }
  return root
}

const measure = (root, files, limits = {}) =>
  organisationMetrics({ root, docName: 'CLAUDE.md', limits: { ...DEFAULTS.limits, ...limits } }, [], files).violations

const CHAIN = { 'CLAUDE.md': 3000, 'a/CLAUDE.md': 2000, 'a/b/CLAUDE.md': 2000 }

test('docMaxBytes : un CLAUDE.md de 3 000 octets au-delà de 2 048 → une violation (chemin, valeur, limite)', () => {
  const root = tree({ 'CLAUDE.md': 100, 'src/CLAUDE.md': 3000 })
  try {
    const v = measure(root, ['CLAUDE.md', 'src/CLAUDE.md'], { docMaxBytes: 2048 })
    assert.deepEqual(v.docMaxBytes, [{ key: 'src/CLAUDE.md', value: 3000, limit: 2048 }])
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('docChainBytes : racine 3 k + dossier 2 k + sous-dossier 2 k au-delà de 6 144 → le sous-dossier seul, chaîne citée', () => {
  const root = tree(CHAIN)
  try {
    const v = measure(root, Object.keys(CHAIN), { docChainBytes: 6144 })
    assert.deepEqual(v.docChainBytes, [{ key: 'a/b/CLAUDE.md', value: 7000, limit: 6144, chain: ['CLAUDE.md', 'a/CLAUDE.md', 'a/b/CLAUDE.md'] }])
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('docChainBytes : un dossier intermédiaire sans CLAUDE.md est sauté dans la chaîne', () => {
  const root = tree({ 'CLAUDE.md': 3000, 'a/b/CLAUDE.md': 4000 })
  try {
    const v = measure(root, ['CLAUDE.md', 'a/b/CLAUDE.md'], { docChainBytes: 6144 })
    assert.deepEqual(v.docChainBytes.map((x) => x.chain), [['CLAUDE.md', 'a/b/CLAUDE.md']])
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('défauts null : ni règle ni violation nouvelle, les listes existantes inchangées', () => {
  assert.equal(DEFAULTS.limits.docMaxBytes, null)
  assert.equal(DEFAULTS.limits.docChainBytes, null)
  const root = tree({ ...CHAIN, 'a/b/c/CLAUDE.md': 30000 })
  try {
    const v = measure(root, [...Object.keys(CHAIN), 'a/b/c/CLAUDE.md'])
    assert.deepEqual(Object.keys(v), ['filesPerDir', 'docMaxLines', 'docRequired', 'docLinks'])
    assert.equal(Object.values(v).reduce((s, l) => s + l.length, 0), 0)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('baseline et diff : un écart connu est toléré, un nouveau est ajouté', () => {
  const root = tree({ ...CHAIN, 'c/CLAUDE.md': 2500 })
  try {
    const v = measure(root, [...Object.keys(CHAIN), 'c/CLAUDE.md'], { docMaxBytes: 2048, docChainBytes: 6144 })
    assert.deepEqual(v.docMaxBytes.map((x) => x.key), ['CLAUDE.md', 'c/CLAUDE.md'])
    const baseline = { rules: { docMaxBytes: ['CLAUDE.md'], docChainBytes: ['a/b/CLAUDE.md'] } }
    const c = compare({ strictBaseline: true }, v, baseline)
    assert.deepEqual(c.added.docMaxBytes.map((x) => x.key), ['c/CLAUDE.md'])
    assert.equal(c.added.docChainBytes, undefined)
    assert.equal(c.tolerated, 2)

    const doc = (violations) => ({ summary: {}, groups: [], violations })
    const d = diffMetrics({ doc: doc({ docMaxBytes: [{ key: 'CLAUDE.md' }], docChainBytes: v.docChainBytes }) }, { doc: doc(v) })
    assert.deepEqual(d.violations.docMaxBytes.added, ['c/CLAUDE.md'])
    assert.deepEqual(d.violations.docChainBytes.added, [])
    assert.equal(d.totals.added, 1)
  } finally { rmSync(root, { recursive: true, force: true }) }
})
