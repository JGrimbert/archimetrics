// AM-19 : requête dérivée de la fiche du lot (chantier, objectif, chemins du périmètre ; requête donnée ajoutée ; fiche
// absente signalée), références de la fiche prises d'office (après l'explicite, avant la recherche, soumises au budget,
// dépôt lié compris, référence introuvable signalée) ; arbres lus jamais modifiés.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateContextPack } from '../../src/documents/contrats/index.mjs'
import { buildPack } from '../../src/documents/paquet/index.mjs'
import { ficheQuery, ficheReferences, objectiveOf, parseFiche, perimeterPaths } from '../../src/documents/recherche/fiche.mjs'
import { search } from '../../src/documents/recherche/index.mjs'
import { makeLinkedRepo } from './arbres-code.mjs'
import { cleanup, makeRepo, snapshot, write } from './arbres-factices.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const FICHE = [
  '---', 'id: AM-9', 'projet: factice', 'chantier: Guide relié — détail', 'statut: en cours',
  'perimetre: [docs/**, src/a.js, test/*.test.mjs]', 'depend_de: [AM-1, D-002]', '---',
  '## Objectif', 'Relire le guide en CRLF.', '', 'Second paragraphe ignoré.', '',
  '## Détail', 'Voir `docs/guide.md:3`, `README.md`, `src/outil.ts`, `absent/fichier.md`, `--lot <id>`, D-999 et `AF-2`.', '',
].join('\n')
const DECISIONS = '# Registre\n\n### D-001 — Première\n- texte un\n\n### D-002 — Seconde\n- texte deux\n'
const OTHER = (id, projet) => `---\nid: ${id}\nprojet: ${projet}\nchantier: Sujet ${id}\n---\n## Objectif\nTexte ${id}.\n`

const repo = makeRepo()
const linked = makeLinkedRepo()
const archi = mkdtempSync(join(tmpdir(), 'am19-archi-'))
write(archi, 'lots/AM-9.md', FICHE)
write(archi, 'lots/AM-1.md', OTHER('AM-1', 'factice'))
write(archi, 'lots/AF-2.md', OTHER('AF-2', 'archiforge'))
write(archi, 'ARCHI_DECISIONS.md', DECISIONS)
after(() => cleanup(repo, linked, archi))

const bin = (...args) => spawnSync(process.execPath, [join(ROOT, 'bin', 'archimetrics.mjs'), ...args, '--root', repo, '--archi', archi], { encoding: 'utf8' })
const DERIVED = 'Guide relié — détail Relire le guide en CRLF. docs src/a.js test'

test('fiche : chantier, premier paragraphe de l’objectif, chemins du périmètre sans jokers, références par ordre d’apparition', () => {
  const fiche = parseFiche(FICHE)
  assert.deepEqual([fiche.id, fiche.projet], ['AM-9', 'factice'])
  assert.equal(objectiveOf(FICHE), 'Relire le guide en CRLF.')
  assert.deepEqual(perimeterPaths('[src/documents/recherche/**, bin/x.mjs, test/*.test.mjs, *]'), ['src/documents/recherche', 'bin/x.mjs', 'test'])
  assert.equal(ficheQuery(fiche), DERIVED)
  assert.equal(ficheQuery(fiche, 'zut'), `${DERIVED} zut`, 'la requête donnée s’ajoute')
  const refs = ficheReferences(fiche)
  assert.deepEqual(refs.map((r) => [r.ref, r.kind]), [
    ['AM-1', 'lot'], ['D-002', 'décision'], ['docs/guide.md:3', 'chemin'], ['README.md', 'chemin'], ['src/outil.ts', 'chemin'],
    ['absent/fichier.md', 'chemin'], ['D-999', 'décision'], ['AF-2', 'lot'],
  ], 'ni la fiche elle-même, ni `--lot <id>`')
  assert.deepEqual(refs[2].lines, [3, 3])
})

test('chercher --lot : requête dérivée de la fiche, requête donnée ajoutée, fiche absente signalée', () => {
  const run = search({ root: repo, archi, lot: 'AM-9', query: '', max: 50 })
  assert.equal(run.query, DERIVED)
  assert.equal(run.ficheMissing, false)
  assert.ok(run.results.some((r) => r.passage.artifact_id === 'git:factice:docs/guide.md'))
  assert.ok(run.results.every((r) => r.query === DERIVED))
  assert.equal(search({ root: repo, archi, lot: 'AM-9', query: 'zut' }).query, `${DERIVED} zut`)
  const absent = search({ root: repo, archi, lot: 'AM-404', query: 'guide' })
  assert.deepEqual([absent.ficheMissing, absent.query], [true, 'guide'])
  const json = bin('chercher', '--lot', 'AM-9', '--json')
  assert.equal(json.status, 0, json.stderr)
  assert.equal(JSON.parse(json.stdout).query, DERIVED)
  assert.match(bin('chercher', '--lot', 'AM-9').stdout, /Recherche « Guide relié — détail Relire/)
  const missing = bin('chercher', '--lot', 'AM-404')
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /fiche AM-404 introuvable/)
})

test('paquet --lot : références de la fiche après l’explicite et avant la recherche, dépôt lié compris, introuvables signalées', () => {
  const before = [snapshot(repo, ['.git']), snapshot(linked, ['.git']), snapshot(archi)]
  const run = buildPack({ root: repo, archi, depots: [linked], lot: 'AM-9', explicit: ['git:factice:README.md'], budget: 100000 })
  assert.deepEqual(validateContextPack(run.pack).errors, [])
  assert.equal(run.query, DERIVED)
  const reasons = run.pack.included.map((e) => e.reason)
  assert.match(reasons[0], /^sélection explicite/)
  const cited = run.pack.included.filter((e) => e.reason.startsWith('référence de la fiche'))
  assert.deepEqual(cited.map((e) => e.reason), [
    'référence de la fiche (AM-1)', 'référence de la fiche (D-002)', 'référence de la fiche (docs/guide.md:3)',
    'référence de la fiche (src/outil.ts)', 'référence de la fiche (AF-2)',
  ], 'README.md déjà explicite : pris une seule fois')
  assert.ok(cited.every((e) => e.explicit === false))
  assert.equal(cited[3].passage.artifact_id, 'git:lie:src/outil.ts')
  const firstResult = reasons.findIndex((r) => r.startsWith('résultat'))
  assert.ok(firstResult < 0 || firstResult > reasons.lastIndexOf(cited.at(-1).reason))
  assert.deepEqual(run.referencesMissing, ['absent/fichier.md', 'D-999'])
  assert.deepEqual([snapshot(repo, ['.git']), snapshot(linked, ['.git']), snapshot(archi)], before)
})

test('paquet --lot : les références restent soumises au budget (exclusion budget motivée)', () => {
  const run = buildPack({ root: repo, archi, lot: 'AM-9', budget: 1 })
  assert.equal(run.pack.included.length, 0)
  assert.equal(run.pack.overruns.length, 0)
  assert.ok(run.pack.excluded.length >= 4 && run.pack.excluded.every((e) => e.reason === 'budget'))
  assert.deepEqual(validateContextPack(run.pack).errors, [])
})

test('CLI paquet --lot : requête effective dans le résumé et le JSON (hors manifeste), fiche absente → code 1', () => {
  const summary = bin('paquet', '--lot', 'AM-9')
  assert.equal(summary.status, 0, summary.stderr)
  assert.match(summary.stdout, /Requête : « Guide relié/)
  assert.match(summary.stdout, /référence\(s\) de la fiche introuvable\(s\) : src\/outil\.ts, absent\/fichier\.md, D-999/, 'sans --depot, src/outil.ts ne désigne rien')
  const json = bin('paquet', '--lot', 'AM-9', '--json')
  const out = JSON.parse(json.stdout)
  assert.deepEqual([out.requete, out.fiche], [DERIVED, 'AM-9'])
  assert.deepEqual(validateContextPack(out.pack).errors, [])
  assert.match(json.stderr, /référence de la fiche introuvable : D-999/)
  const absent = bin('paquet', '--lot', 'AM-404')
  assert.equal(absent.status, 1)
  assert.match(absent.stdout, /fiche AM-404 introuvable/)
})
