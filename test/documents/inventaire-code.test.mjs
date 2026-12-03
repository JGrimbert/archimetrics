// AM-18 : code suivi inventorié en `git.code` (exclusions signalées), dépôts liés `--depot` sur inventaire, chercher et
// paquet (project_id propre, dossier hors Git signalé, aucune écriture), déterminisme, aucune dépendance nouvelle.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateArtifact } from '../../src/documents/contrats/index.mjs'
import { CACHE_PATH, runInventory } from '../../src/documents/inventaire/index.mjs'
import { buildPack } from '../../src/documents/paquet/index.mjs'
import { search } from '../../src/documents/recherche/index.mjs'
import { makeCodeRepo, makeLinkedRepo } from './arbres-code.mjs'
import { cleanup, snapshot, write } from './arbres-factices.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const BIN = join(ROOT, 'bin', 'archimetrics.mjs')
const repo = makeCodeRepo()
const linked = makeLinkedRepo()
const plain = mkdtempSync(join(tmpdir(), 'am18-hors-git-'))
write(plain, 'notes.md', '# Notes\n')
after(() => cleanup(repo, linked, plain))

const codeIds = (run) => run.artifacts.filter((a) => a.artifact_type === 'git.code').map((a) => a.artifact_id)

test('code suivi inventorié en git.code, chaque artefact valide ; trop gros et minifié signalés ; non suivi absent', () => {
  const run = runInventory({ root: repo, write: false })
  assert.deepEqual(run.invalid, [])
  assert.deepEqual(codeIds(run), [
    'git:racine:src/Bouton.svelte', 'git:racine:src/Carte.vue', 'git:racine:src/lecteur.py', 'git:racine:src/module.mjs',
    'git:racine:src/sans-declaration.js', 'git:racine:test/module.test.mjs',
  ])
  for (const a of run.artifacts) assert.deepEqual(validateArtifact(a).errors, [], a.artifact_id)
  const mod = run.artifacts.find((a) => a.artifact_id === 'git:racine:src/module.mjs')
  assert.deepEqual([mod.producer_id, mod.project_id, mod.title, mod.location], ['git', 'racine', 'src/module.mjs', { path: 'src/module.mjs' }])
  const skipped = run.warnings.filter((w) => w.reason === 'écarté').map((w) => w.where)
  assert.deepEqual(skipped, ['dist/gros.js', 'dist/min.js'])
  assert.match(run.warnings.find((w) => w.where === 'dist/gros.js').detail, /256 Ko/)
  assert.match(run.warnings.find((w) => w.where === 'dist/min.js').detail, /1 000 caractères/)
  assert.ok(!run.artifacts.some((a) => a.artifact_id.endsWith('brouillon.js') || a.artifact_id.endsWith('.css')))
})

test('CLI inventaire : les fichiers écartés apparaissent dans le résumé', () => {
  const out = spawnSync(process.execPath, [BIN, 'inventaire', '--root', repo], { encoding: 'utf8' })
  assert.equal(out.status, 0, out.stderr)
  assert.match(out.stdout, /⚠ git dist\/gros\.js : écarté/)
  assert.match(out.stdout, /⚠ git dist\/min\.js : écarté/)
})

test('--depot : artefacts du dépôt lié avec son project_id ; dossier hors Git signalé ; doublon écarté', () => {
  const run = runInventory({ root: repo, depots: [linked, plain, linked], write: false })
  assert.deepEqual(run.invalid, [])
  const lie = run.artifacts.filter((a) => a.project_id === 'lie').map((a) => [a.artifact_id, a.artifact_type])
  assert.deepEqual(lie, [['git:lie:docs/lien.md', 'git.markdown'], ['git:lie:src/outil.ts', 'git.code']])
  assert.equal(run.roots.lie, linked)
  const plainName = Object.keys(run.roots).find((k) => run.roots[k] === plain)
  assert.ok(run.warnings.some((w) => w.where === `${plainName}:.` && /pas un dépôt Git/.test(w.detail)))
  assert.ok(run.warnings.some((w) => w.reason === 'écarté' && /en double/.test(w.detail)))
})

test('--depot sur chercher et paquet : passages du dépôt lié lus sous son dossier', () => {
  const found = search({ root: repo, depots: [linked], query: 'zanzibar', max: 5 })
  assert.deepEqual(found.unread, [])
  const where = found.results.map((r) => r.passage.artifact_id)
  assert.ok(where.includes('git:lie:src/outil.ts') && where.includes('git:lie:docs/lien.md'), where.join(', '))
  const code = found.results.find((r) => r.passage.artifact_id === 'git:lie:src/outil.ts')
  assert.deepEqual([code.passage.section, code.passage.lines], [['zanzibar'], [1, 3]])
  const pack = buildPack({ root: repo, depots: [linked], query: 'zanzibar', budget: 4000, max: 5 })
  assert.ok(pack.pack.included.some((p) => p.passage.artifact_id.startsWith('git:lie:')))
  assert.equal(search({ root: repo, query: 'zanzibar' }).results.length, 0)
})

test('CLI : --depot répétable sur inventaire, chercher et paquet', () => {
  const inv = spawnSync(process.execPath, [BIN, 'inventaire', '--root', repo, '--depot', linked, '--depot', plain, '--json'], { encoding: 'utf8' })
  assert.equal(inv.status, 0, inv.stderr)
  const doc = JSON.parse(inv.stdout)
  assert.ok(doc.artifacts.some((a) => a.artifact_id === 'git:lie:src/outil.ts'))
  assert.ok(doc.warnings.some((w) => /pas un dépôt Git/.test(w.detail)))
  const ch = spawnSync(process.execPath, [BIN, 'chercher', 'zanzibar', '--depot', linked, '--root', repo, '--json'], { encoding: 'utf8' })
  assert.equal(ch.status, 0, ch.stderr)
  assert.equal(JSON.parse(ch.stdout).query, 'zanzibar')
  assert.ok(JSON.parse(ch.stdout).results.length > 0)
  const pq = spawnSync(process.execPath, [BIN, 'paquet', '--requete', 'zanzibar', '--root', repo, '--depot', linked, '--json'], { encoding: 'utf8' })
  assert.equal(pq.status, 0, pq.stderr)
  assert.ok(JSON.parse(pq.stdout).included.some((p) => p.passage.artifact_id.startsWith('git:lie:')))
})

test('aucune écriture dans le dépôt lié ; cache sous --root, une entrée par dépôt, gardée sans --depot', () => {
  const before = snapshot(linked)
  runInventory({ root: repo, depots: [linked] })
  search({ root: repo, depots: [linked], query: 'zanzibar' })
  buildPack({ root: repo, depots: [linked], query: 'zanzibar', budget: 4000, max: 5 })
  runInventory({ root: repo, depots: [linked] })
  assert.deepEqual(snapshot(linked), before)
  const cached = JSON.parse(readFileSync(join(repo, CACHE_PATH), 'utf8')).artifacts
  assert.ok(cached.some((a) => a.project_id === 'lie') && cached.some((a) => a.project_id === 'racine'))
  const alone = runInventory({ root: repo })
  assert.ok(!alone.artifacts.some((a) => a.project_id === 'lie'))
  assert.ok(JSON.parse(readFileSync(join(repo, CACHE_PATH), 'utf8')).artifacts.some((a) => a.project_id === 'lie'))
})

test('déterminisme : deux passages inchangés, avec ou sans --depot, donnent la même sortie', () => {
  for (const depots of [[], [linked, plain]]) {
    const a = runInventory({ root: repo, depots, write: false })
    const b = runInventory({ root: repo, depots, write: false })
    assert.equal(JSON.stringify(b), JSON.stringify(a))
    const s1 = search({ root: repo, depots, query: 'somme zanzibar lire' })
    const s2 = search({ root: repo, depots, query: 'somme zanzibar lire' })
    assert.equal(JSON.stringify(s2), JSON.stringify(s1))
    const p1 = buildPack({ root: repo, depots, query: 'somme zanzibar', budget: 4000, max: 5 }).pack
    const p2 = buildPack({ root: repo, depots, query: 'somme zanzibar', budget: 4000, max: 5 }).pack
    assert.equal(JSON.stringify(p2), JSON.stringify(p1))
  }
})

test('aucune dépendance npm nouvelle ; src/documents n’importe ni src/metrics ni src/analyze', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), ['@vue/compiler-sfc', 'typescript'])
  assert.equal(pkg.devDependencies, undefined)
  const out = spawnSync('git', ['grep', '-n', '-E', "from ['\"][./]*(metrics|analyze)/|src/(metrics|analyze)/", '--', 'src/documents'], { cwd: ROOT, encoding: 'utf8' })
  assert.equal(out.stdout, '', out.stdout)
})
