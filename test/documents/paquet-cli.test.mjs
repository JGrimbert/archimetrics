// AM-16 : paquet sur l'inventaire réel d'arbres factices (dépôt, fiches et décisions d'archi) et CLI `paquet` — résumé,
// manifeste JSON valide, texte assemblé, sélection introuvable, usage ; aucun fichier écrit dans les arbres lus.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateContextPack } from '../../src/documents/contrats/index.mjs'
import { parsePaquetArgs } from '../../src/documents/paquet/cli.mjs'
import { ENGINE_VERSION, buildPack } from '../../src/documents/paquet/index.mjs'
import { cleanup, makeArchi, makeRepo, snapshot } from './arbres-factices.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const repo = makeRepo()
const archi = makeArchi()
after(() => cleanup(repo, archi))

const cli = (...args) => spawnSync(process.execPath, [join(ROOT, 'bin', 'archimetrics.mjs'), 'paquet', ...args, '--root', repo, '--archi', archi], { encoding: 'utf8' })

test('buildPack : fiche explicite gardée, décision trouvée par la recherche, manifeste valide, arbres non modifiés', () => {
  const before = [snapshot(repo, ['.git']), snapshot(archi)]
  const run = buildPack({ root: repo, archi, query: 'D-002 seconde', lot: 'AM-1', explicit: ['archi:factice:lots/AM-1'], budget: 1000 })
  assert.deepEqual(validateContextPack(run.pack).errors, [])
  assert.equal(run.pack.engine_version, ENGINE_VERSION)
  assert.deepEqual(run.pack.mission, { project_id: 'factice', lot: 'AM-1', objective: null })
  assert.equal(run.pack.included[0].passage.artifact_id, 'archi:factice:lots/AM-1')
  assert.equal(run.pack.included[0].explicit, true)
  assert.ok(run.pack.included.some((e) => e.passage.artifact_id === 'archi:archi:decisions/D-002' && !e.explicit))
  assert.deepEqual(run.missing, [])
  assert.deepEqual([snapshot(repo, ['.git']), snapshot(archi)], before)
})

test('options : requête ou sélection obligatoire, entiers vérifiés, valeurs par défaut', () => {
  assert.ok(parsePaquetArgs([]).error)
  assert.ok(parsePaquetArgs(['--requete', 'x', '--budget', 'beaucoup']).error)
  const o = parsePaquetArgs(['--inclure', 'a,b', '--lot', 'AM-1'])
  assert.deepEqual([o.explicit, o.budget, o.max, o.lot, o.query], [['a', 'b'], 8000, 20, 'AM-1', ''])
})

test('CLI : résumé, --json valide, --texte avec document:lignes, sélection introuvable → code 1, usage → code 2', () => {
  const summary = cli('--requete', 'guide', '--inclure', 'git:factice:README.md', '--budget', '5')
  assert.equal(summary.status, 0, summary.stderr)
  assert.match(summary.stdout, /passage\(s\) inclus/)
  assert.match(summary.stdout, /dépassement de \d+ jetons/)
  const json = cli('--requete', 'guide', '--json')
  assert.equal(json.status, 0, json.stderr)
  const pack = JSON.parse(json.stdout)
  assert.deepEqual(validateContextPack(pack).errors, [])
  assert.equal(pack.budget.measured, null)
  const text = cli('--requete', 'guide', '--texte')
  assert.match(text.stdout, /## git:factice:docs\/guide\.md:1-3/)
  assert.match(text.stdout, /En CRLF\./)
  const missing = cli('--inclure', 'nulle:part')
  assert.equal(missing.status, 1)
  assert.match(missing.stdout, /sélection introuvable : nulle:part/)
  assert.equal(cli().status, 2)
})
