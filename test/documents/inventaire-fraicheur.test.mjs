// AM-14 : fraîcheur de l'inventaire face au passage précédent — fichier modifié, supprimé, illisible, source absente :
// l'artefact passe « à vérifier » ou est signalé, il n'est jamais retiré en silence.

import assert from 'node:assert/strict'
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, test } from 'node:test'
import { validateArtifact } from '../../src/documents/contrats/index.mjs'
import { contentHash } from '../../src/documents/inventaire/commun.mjs'
import { CACHE_PATH, reconcile, runInventory } from '../../src/documents/inventaire/index.mjs'
import { cleanup, makeArchi, makeRepo, write } from './arbres-factices.mjs'

let repo
let archi
beforeEach(() => {
  repo = makeRepo()
  archi = makeArchi()
  runInventory({ root: repo, archi })
})
afterEach(() => cleanup(repo, archi))

const find = (run, id) => run.artifacts.find((a) => a.artifact_id === id)
const allValid = (run) => run.artifacts.every((a) => validateArtifact(a).ok)

test('fichier modifié : « à vérifier » avec l’écart d’empreintes', () => {
  const before = find(runInventory({ root: repo, archi, write: false }), 'git:factice:README.md')
  write(repo, 'README.md', '# Factice\n\nModifié.\n')
  const run = runInventory({ root: repo, archi })
  const a = find(run, 'git:factice:README.md')
  assert.equal(a.freshness, 'à vérifier')
  assert.deepEqual(a.stale, { expected: before.content_hash, observed: contentHash('# Factice\n\nModifié.\n') })
  assert.equal(a.content_hash, a.stale.observed)
  assert.equal(find(run, 'git:factice:docs/guide.md').freshness, 'confirmé')
  assert.ok(allValid(run))
})

test('passer de LF à CRLF ne rend pas un artefact périmé', () => {
  write(repo, 'README.md', '# Factice\r\n\r\nUn dépôt de test.\r\n')
  assert.equal(find(runInventory({ root: repo, archi }), 'git:factice:README.md').freshness, 'confirmé')
})

test('fichier supprimé : l’artefact reste listé, « à vérifier », source observée null, passage après passage', () => {
  rmSync(join(repo, 'docs', 'guide.md'))
  rmSync(join(repo, '.archimetrics', 'history.json'))
  rmSync(join(archi, 'lots', 'AM-1.md'))
  for (let i = 0; i < 2; i++) {
    const run = runInventory({ root: repo, archi })
    for (const id of ['git:factice:docs/guide.md', 'archimetrics:factice:.archimetrics/history.json', 'archi:factice:lots/AM-1']) {
      const a = find(run, id)
      assert.ok(a, `${id} retiré en silence`)
      assert.equal(a.freshness, 'à vérifier')
      assert.equal(a.stale.observed, null)
    }
    assert.ok(run.warnings.some((w) => w.where === 'docs/guide.md' && w.reason === 'absent'))
    assert.ok(allValid(run))
  }
})

test('fichier illisible : signalé, l’artefact reste listé « à vérifier »', () => {
  rmSync(join(repo, 'docs', 'guide.md'))
  mkdirSync(join(repo, 'docs', 'guide.md'))
  rmSync(join(repo, '.archimetrics', 'metrics.json'))
  const run1 = runInventory({ root: repo, archi })
  assert.ok(run1.warnings.some((w) => w.producer_id === 'git' && w.where === 'docs/guide.md' && w.reason === 'illisible'))
  assert.equal(find(run1, 'git:factice:docs/guide.md').freshness, 'à vérifier')
  rmSync(join(archi, 'ARCHI_DECISIONS.md'))
  mkdirSync(join(archi, 'ARCHI_DECISIONS.md'))
  const run2 = runInventory({ root: repo, archi })
  assert.ok(run2.warnings.some((w) => w.producer_id === 'archi' && w.where === 'ARCHI_DECISIONS.md' && w.reason === 'illisible'))
  assert.equal(find(run2, 'archi:archi:decisions/D-001').freshness, 'à vérifier')
  assert.ok(allValid(run2))
})

test('source entière absente (référentiel archi introuvable) : signalée, ses artefacts restent listés « à vérifier »', () => {
  const run = runInventory({ root: repo, archi: join(archi, 'introuvable') })
  assert.ok(run.warnings.some((w) => w.producer_id === 'archi' && w.where === 'lots' && w.reason === 'absent'))
  assert.ok(run.warnings.some((w) => w.producer_id === 'archi' && w.where === 'ARCHI_DECISIONS.md' && w.reason === 'absent'))
  const listed = run.artifacts.filter((a) => a.producer_id === 'archi')
  assert.equal(listed.length, 4)
  assert.ok(listed.every((a) => a.freshness === 'à vérifier' && a.stale.observed === null))
  assert.ok(allValid(run))
})

test('une source absente au passage suivant garde ses artefacts « à vérifier »', () => {
  renameSync(join(archi, 'lots'), join(archi, 'lots-ailleurs'))
  const run = runInventory({ root: repo, archi })
  assert.ok(run.warnings.some((w) => w.producer_id === 'archi' && w.where === 'lots' && w.reason === 'absent'))
  assert.equal(find(run, 'archi:factice:lots/AM-1').freshness, 'à vérifier')
  assert.equal(find(run, 'archi:archi:decisions/D-001').freshness, 'confirmé')
})

test('un producteur absent du passage (sans --archi) ne périme pas ses artefacts en cache', () => {
  runInventory({ root: repo })
  const run = runInventory({ root: repo, archi })
  assert.ok(run.artifacts.filter((a) => a.producer_id === 'archi').every((a) => a.freshness === 'confirmé'))
})

test('cache corrompu : vaut un premier passage', () => {
  writeFileSync(join(repo, CACHE_PATH), '{ corrompu')
  const run = runInventory({ root: repo, archi })
  assert.ok(run.artifacts.every((a) => a.freshness === 'confirmé'))
})

test('reconcile garde une contradiction signalée et trie par identifiant', () => {
  const h = contentHash('x')
  const prev = [{ artifact_id: 'b', content_hash: h, freshness: 'contradictoire' }]
  const out = reconcile([{ artifact_id: 'b', content_hash: h, freshness: 'confirmé' }, { artifact_id: 'a', content_hash: h, freshness: 'confirmé' }], prev)
  assert.deepEqual(out.map((a) => [a.artifact_id, a.freshness]), [['a', 'confirmé'], ['b', 'contradictoire']])
})
