// AM-13 : contrats du moteur documentaire — exemples des trois sources, provenance et péremption, type de mesure des
// jetons, refus des documents malformés.

import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  SCHEMAS, observeFreshness, refreshArtifact, refreshPack, stalePassages, validate, validateArtifact,
  validateContextPack, validatePassage, validateSearchResult,
} from '../../src/documents/contrats/index.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const EXEMPLES = join(ROOT, 'docs', 'document-context-engine', 'exemples')
const load = (name) => JSON.parse(readFileSync(join(EXEMPLES, name), 'utf8'))
const clone = (v) => structuredClone(v)
const NEW_HASH = `sha256:${'0'.repeat(64)}`

test('chaque exemple JSON est valide pour le schéma qu’il déclare', () => {
  const files = readdirSync(EXEMPLES).filter((f) => f.endsWith('.json'))
  assert.ok(files.length >= 6)
  const seen = new Set()
  for (const f of files) {
    const doc = load(f)
    assert.deepEqual(validate(doc), { ok: true, errors: [] }, f)
    seen.add(doc.schema)
  }
  assert.deepEqual([...seen].sort(), [...SCHEMAS].sort(), 'les quatre contrats ont un exemple')
})

test('les trois sources de D-127 publient sous le même contrat, chacune avec ses propres emplacements', () => {
  const sources = ['artefact-archimetrics.json', 'artefact-markdown.json', 'artefact-fiche-archi.json'].map(load)
  assert.deepEqual(sources.map((a) => a.producer_id), ['archimetrics', 'git', 'archi'])
  for (const a of sources) assert.ok(validateArtifact(a).ok)
  // Un producteur tiers, sans aucun chemin d'ArchiMetrics, est accepté tel quel.
  const tiers = { ...clone(sources[1]), producer_id: 'wiki', artifact_type: 'wiki.page', location: { uri: 'https://exemple.org/page' } }
  assert.ok(validateArtifact(tiers).ok)
  // Le code des contrats ne cite aucun chemin interne d'ArchiMetrics.
  const dir = join(ROOT, 'src', 'documents', 'contrats')
  for (const f of readdirSync(dir)) assert.doesNotMatch(readFileSync(join(dir, f), 'utf8'), /\.archimetrics\/|src\/metrics/, f)
})

test('la provenance remonte à la source d’origine : commit ou version, et dérivations', () => {
  const fiche = load('artefact-fiche-archi.json')
  assert.equal(fiche.derived_from[0].artifact_id, load('artefact-markdown.json').artifact_id)
  const sansOrigine = { ...clone(fiche), origin: { repository: null, commit: null, version: null } }
  assert.match(validateArtifact(sansOrigine).errors.join('\n'), /origin : commit ou version/)
  const derivation = { ...clone(fiche), derived_from: [{ artifact_id: 'x', content_hash: 'md5:abc' }] }
  assert.match(validateArtifact(derivation).errors.join('\n'), /derived_from\[0\]\.content_hash/)
  const passage = load('passage.json')
  assert.equal(passage.artifact_hash, load('artefact-markdown.json').content_hash, 'le passage cite l’empreinte de son document')
  assert.deepEqual(passage.lines, [350, 364])
})

test('un changement d’empreinte rend l’artefact visiblement périmé', () => {
  const a = load('artefact-markdown.json')
  assert.equal(observeFreshness(a, a.content_hash), 'confirmé')
  assert.equal(observeFreshness(a, NEW_HASH), 'à vérifier')
  assert.equal(observeFreshness(a, null), 'à vérifier', 'source supprimée')
  assert.equal(observeFreshness({ ...a, freshness: 'contradictoire' }, a.content_hash), 'contradictoire')
  const vu = refreshArtifact(a, NEW_HASH)
  assert.equal(vu.freshness, 'à vérifier')
  assert.deepEqual(vu.stale, { expected: a.content_hash, observed: NEW_HASH })
  assert.ok(validateArtifact(vu).ok, 'la copie rafraîchie reste conforme')
  assert.equal(refreshArtifact(a, a.content_hash).stale, null)
})

test('un changement d’empreinte rend les passages d’un paquet visiblement périmés', () => {
  const pack = load('paquet.json')
  const md = 'git:archimetrics:docs/document-context-engine/cadrage.md'
  assert.deepEqual(stalePassages(pack, { [md]: pack.included[1].passage.artifact_hash }), [])
  const stale = stalePassages(pack, { [md]: NEW_HASH })
  assert.deepEqual(stale.map((s) => [s.index, s.observed]), [[1, NEW_HASH]])
  const vu = refreshPack(pack, { [md]: NEW_HASH })
  assert.deepEqual(vu.included.map((e) => e.freshness), ['confirmé', 'à vérifier'])
  assert.equal(vu.stale.length, 1)
  assert.ok(validateContextPack(vu).ok)
  assert.equal(pack.included[1].freshness, 'confirmé', 'le paquet d’origine n’est pas modifié')
})

test('un jeton estimé n’est jamais présenté comme réel : le type de mesure est obligatoire', () => {
  const a = load('artefact-markdown.json')
  const sansMesure = clone(a)
  delete sansMesure.tokens.measure
  assert.match(validateArtifact(sansMesure).errors.join('\n'), /tokens\.measure : type de mesure obligatoire/)
  assert.match(validateArtifact({ ...a, tokens: { ...a.tokens, measure: 'approx' } }).errors.join('\n'), /tokens\.measure/)
  const p = load('passage.json')
  assert.ok(!validatePassage({ ...p, tokens: { value: 3, method: 'caractères/4' } }).ok)
})

test('le budget du paquet sépare l’estimation de la mesure réelle', () => {
  const pack = load('paquet.json')
  const reelCommeEstime = clone(pack)
  reelCommeEstime.budget.estimated.measure = 'réel'
  assert.match(validateContextPack(reelCommeEstime).errors.join('\n'), /budget\.estimated\.measure : « estimé » attendu/)
  const estimeCommeReel = clone(pack)
  estimeCommeReel.budget.measured.measure = 'estimé'
  assert.match(validateContextPack(estimeCommeReel).errors.join('\n'), /budget\.measured\.measure : « réel » attendu/)
  const sansMesureReelle = clone(pack)
  sansMesureReelle.budget.measured = null
  assert.ok(validateContextPack(sansMesureReelle).ok)
})

test('les inclusions et exclusions portent leurs raisons', () => {
  const pack = load('paquet.json')
  const sansRaison = clone(pack)
  delete sansRaison.included[0].reason
  assert.match(validateContextPack(sansRaison).errors.join('\n'), /included\[0\]\.reason/)
  const raisonInconnue = clone(pack)
  raisonInconnue.excluded[0].reason = 'humeur'
  assert.match(validateContextPack(raisonInconnue).errors.join('\n'), /excluded\[0\]\.reason/)
  const passageCasse = clone(pack)
  passageCasse.included[1].passage.lines = [10, 2]
  assert.match(validateContextPack(passageCasse).errors.join('\n'), /included\[1\]\.passage\.lines/)
})

test('le résultat de recherche exige un score explicable et un passage conforme', () => {
  const r = load('resultat-recherche.json')
  assert.match(validateSearchResult({ ...r, reasons: [] }).errors.join('\n'), /au moins une raison/)
  assert.match(validateSearchResult({ ...r, rank: 0 }).errors.join('\n'), /rank/)
  const casse = clone(r)
  casse.passage.pointer = 'files'
  assert.match(validateSearchResult(casse).errors.join('\n'), /passage\.pointer/)
})

test('emplacement : exactement un chemin relatif ou une URI', () => {
  const a = load('artefact-markdown.json')
  const err = (location) => validateArtifact({ ...a, location }).errors.join('\n')
  assert.match(err({ path: '../hors.md' }), /chemin relatif/)
  assert.match(err({ path: 'C:/abs.md' }), /chemin relatif/)
  assert.match(err({ path: 'a.md', uri: 'archi://x' }), /exactement un champ/)
  assert.match(err({ uri: 'pas une uri' }), /URI/)
})

test('champs inconnus tolérés, schéma inconnu ou version future refusés', () => {
  const a = load('artefact-markdown.json')
  assert.ok(validateArtifact({ ...a, futur: 1 }).ok)
  assert.match(validate({ ...a, schema: 'archi.doc.artifact/2' }).errors[0], /inconnu/)
  assert.ok(!validate(null).ok)
  assert.ok(!validateArtifact([]).ok)
})
