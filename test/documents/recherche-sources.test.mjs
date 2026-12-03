// AM-15 : recherche sur l'inventaire réel d'arbres factices — relecture des sources (dépôt, fiches, décisions),
// fraîcheur reportée après modification d'une source, cache de l'inventaire non écrit, CLI `chercher`.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateSearchResult } from '../../src/documents/contrats/index.mjs'
import { runInventory } from '../../src/documents/inventaire/index.mjs'
import { queryOf } from '../../src/documents/recherche/cli.mjs'
import { search } from '../../src/documents/recherche/index.mjs'
import { cleanup, makeArchi, makeRepo, snapshot, write } from './arbres-factices.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const repo = makeRepo()
const archi = makeArchi()
after(() => cleanup(repo, archi))

const cli = (...args) => spawnSync(process.execPath, [join(ROOT, 'bin', 'archimetrics.mjs'), 'chercher', ...args, '--root', repo], { encoding: 'utf8' })

test('recherche sur dépôt et archi : passages relus (fichier, fiche, section de décision), tous valides', () => {
  const run = search({ root: repo, archi, query: 'D-002 seconde', max: 50 })
  assert.equal(run.results[0].passage.artifact_id, 'archi:archi:decisions/D-002')
  assert.deepEqual(run.results[0].passage.lines, [1, 2])
  assert.deepEqual(run.unread, [])
  const all = search({ root: repo, archi, query: 'factice guide objectif texte', max: 100 }).results
  assert.ok(all.some((r) => r.passage.artifact_id === 'archi:factice:lots/AM-1'))
  assert.ok(all.some((r) => r.passage.artifact_id === 'git:factice:docs/guide.md'))
  for (const r of all) assert.deepEqual(validateSearchResult(r).errors, [])
})

test('source modifiée depuis le dernier inventaire : « à vérifier » reporté ; la recherche n’écrit pas le cache', () => {
  runInventory({ root: repo })
  write(repo, 'docs/guide.md', '# Guide\n\nRéécrit avec un mot zeppelin.\n')
  const before = snapshot(repo, ['.git'])
  const [r] = search({ root: repo, query: 'zeppelin' }).results
  assert.equal(r.passage.artifact_id, 'git:factice:docs/guide.md')
  assert.equal(r.freshness, 'à vérifier')
  assert.deepEqual(snapshot(repo, ['.git']), before)
})

test('artefact fourni dont la source a changé depuis : « à vérifier » constaté par l’empreinte relue', () => {
  const artifacts = runInventory({ root: repo, write: false }).artifacts.filter((a) => a.location.path === 'README.md')
  write(repo, 'README.md', '# Factice\n\nUn dépôt de test, modifié : girafe.\n')
  const [r] = search({ root: repo, query: 'girafe', artifacts: artifacts.map((a) => ({ ...a, freshness: 'confirmé' })) }).results
  assert.equal(r.freshness, 'à vérifier')
})

test('CLI chercher : JSON valide et stable, liste lisible, requête absente refusée', () => {
  assert.equal(queryOf(['a', '--max', '3', 'b', '--json', '--lot', 'AM-1']), 'a b')
  const a = cli('guide', '--json')
  const b = cli('guide', '--json')
  assert.equal(a.status, 0, a.stderr)
  assert.equal(a.stdout, b.stdout)
  const doc = JSON.parse(a.stdout)
  assert.ok(doc.results.length > 0)
  assert.deepEqual(doc.invalid, [])
  const text = cli('guide', '--max', '1')
  assert.equal(text.status, 0)
  assert.match(text.stdout, /^ {2}1\. +[\d.]+ {2}git:factice:docs\/guide\.md:\d+-\d+/m)
  assert.match(text.stdout, /titre 3×[\d.]+/)
  assert.equal(cli().status, 2)
})
