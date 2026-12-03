// AM-15 : classement lexical explicable — déterminisme, traçabilité, somme des raisons, cas limites, IDF, contrat.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateSearchResult } from '../../src/documents/contrats/index.mjs'
import { makeArtifact } from '../../src/documents/inventaire/commun.mjs'
import { passagesOf } from '../../src/documents/passages/index.mjs'
import { PROJECT_VALUE, PROJECT_WEIGHT, rank } from '../../src/documents/recherche/classement.mjs'
import { buildIndex, corpusFingerprint, idf } from '../../src/documents/recherche/index-lexical.mjs'
import { splitReferences, tokenize } from '../../src/documents/recherche/termes.mjs'
import { entriesOf } from './corpus-factice.mjs'

const CORPUS = {
  'docs/recherche.md': '# Recherche lexicale\n\n## Classement\nLe classement BM25 pondère les termes rares.\n\n## Limites\nAucune recherche floue.\n',
  'docs/inventaire.md': '# Inventaire\n\nLe classement des artefacts suit D-046 et le lot AM-15.\n\n## Fraîcheur\nEmpreinte sha256.\n',
  'lots/AM-15.md': '# AM-15 · Passages\n\nDécoupage en passages, classement.\n',
}
const SOURCES = Object.fromEntries(Object.entries(CORPUS).map(([k, v]) => [k, v.split('\n')]))
const sum = (r) => r.reasons.reduce((s, x) => s + x.weight * x.value, 0)

test('tokenisation : camelCase, séparateurs, accents, mots vides FR/EN ; références explicites', () => {
  assert.deepEqual(tokenize('getUserList de la Fraîcheur_des-ARTEFACTS'), ['get', 'user', 'list', 'fraicheur', 'artefacts'])
  assert.deepEqual(tokenize('HTMLParser the and'), ['html', 'parser'])
  assert.deepEqual(splitReferences('voir D-046, AM-15 et #8 puis D-046').references, ['D-046', 'AM-15', '#8'])
  assert.deepEqual(tokenize(splitReferences('classement AM-15').rest), ['classement'])
})

test('mêmes entrées et mêmes sources → même sortie, ordre compris, quel que soit l’ordre des passages', () => {
  const entries = entriesOf(CORPUS)
  const a = rank('classement passages AM-15', entries, { lot: 'AM-15' })
  const b = rank('classement passages AM-15', entriesOf(CORPUS), { lot: 'AM-15' })
  const c = rank('classement passages AM-15', [...entries].reverse(), { lot: 'AM-15' })
  assert.ok(a.length >= 3)
  assert.deepEqual(b, a)
  assert.deepEqual(c, a)
  assert.deepEqual(a.map((r) => r.rank), a.map((_, i) => i + 1))
})

test('chaque résultat remonte à son document et à ses lignes ; score = somme des weight × value', () => {
  for (const r of rank('classement termes', entriesOf(CORPUS))) {
    const path = r.passage.artifact_id.replace(/^git:factice:/, '')
    const [from, to] = r.passage.lines
    const text = SOURCES[path].slice(from - 1, to).join('\n').toLowerCase()
    assert.ok(text.includes('classement') || text.includes('termes'), `${path}:${from}-${to}`)
    assert.ok(Math.abs(r.score - sum(r)) < 1e-6)
    assert.ok(r.reasons.every((x) => x.value > 0 && typeof x.criterion === 'string'))
  }
})

test('les résultats passent validateSearchResult (et leur passage validatePassage)', () => {
  const results = rank('classement D-046 #8 fraîcheur', entriesOf(CORPUS), { lot: 'AM-15', max: 50 })
  assert.ok(results.length > 0)
  for (const r of results) assert.deepEqual(validateSearchResult(r).errors, [])
})

test('requête sans résultat : liste vide ; requête de mots vides seulement : liste vide', () => {
  assert.deepEqual(rank('xylophone quasar', entriesOf(CORPUS)), [])
  assert.deepEqual(rank('le la de', entriesOf(CORPUS)), [])
  assert.deepEqual(rank('xylophone', entriesOf(CORPUS), { lot: 'AM-15' }), [], 'le bonus du lot seul ne crée pas de résultat')
})

test('un terme rare pèse plus qu’un terme fréquent (IDF)', () => {
  const docs = {}
  for (let i = 0; i < 8; i += 1) docs[`d${i}.md`] = `# Note ${i}\n\ncommun texte ${i}\n`
  docs['rare.md'] = '# Note rare\n\nrarissime texte\n'
  const entries = entriesOf(docs)
  const index = buildIndex(entries)
  assert.ok(idf(index, 'rarissime') > idf(index, 'commun'))
  const [first] = rank('commun rarissime', entries)
  assert.equal(first.passage.artifact_id, 'git:factice:rare.md')
  const corps = (r) => r.reasons.find((x) => x.criterion === 'corps').value
  const others = rank('commun rarissime', entries).slice(1)
  assert.ok(others.every((r) => corps(first) > corps(r)))
})

test('références : le document désigné (titre, chemin) passe devant celui qui la cite ; bonus du lot visé expliqué', () => {
  const results = rank('AM-15', entriesOf(CORPUS))
  assert.equal(results[0].passage.artifact_id, 'git:factice:lots/AM-15.md')
  assert.deepEqual(results[0].reasons[0], { criterion: 'référence AM-15', weight: 4, value: 1.5 }, 'désigné et cité')
  const cited = results.find((r) => r.passage.artifact_id === 'git:factice:docs/inventaire.md')
  assert.deepEqual(cited.reasons, [{ criterion: 'référence AM-15', weight: 4, value: 0.5 }])
  const withLot = rank('classement', entriesOf(CORPUS), { lot: 'AM-15' })
  assert.ok(withLot.find((r) => r.passage.artifact_id === 'git:factice:docs/inventaire.md').reasons.some((x) => x.criterion === 'lot visé AM-15'))
})

test('doublons (même content_hash) fusionnés ; égalités départagées par l’identifiant', () => {
  const same = '# Note\n\nparagraphe partagé identique\n'
  const results = rank('partagé', entriesOf({ 'b.md': same, 'a.md': same, 'c/a.md': same }))
  assert.equal(results.length, 1)
  assert.equal(results[0].passage.artifact_id, 'git:factice:a.md')
  assert.deepEqual(results[0].duplicates, ['git:factice:b.md:1-3', 'git:factice:c/a.md:1-3'])
  const tie = rank('partagé', entriesOf({ 'b.md': same, 'a.md': same.replace('Note', 'Autre') }))
  assert.deepEqual(tie.map((r) => r.passage.artifact_id), ['git:factice:a.md', 'git:factice:b.md'])
  assert.equal(tie[0].score, tie[1].score)
})

test('document long : les résultats pointent des passages bornés, à la bonne tranche', () => {
  const body = Array.from({ length: 200 }, (_, i) => (i === 150 ? 'aiguille unique' : `foin ${i}`))
  const results = rank('aiguille', entriesOf({ 'long.md': ['# Meule', ...body].join('\n') + '\n' }, { maxLines: 25 }))
  assert.equal(results.length, 1)
  assert.deepEqual(results[0].passage.lines, [151, 175])
})

test('source périmée : la fraîcheur « à vérifier » de l’artefact est reportée sur le résultat', () => {
  const [r] = rank('rarissime', entriesOf({ 'x.md': '# X\n\nrarissime\n' }, { freshness: 'à vérifier' }))
  assert.equal(r.freshness, 'à vérifier')
  assert.ok(validateSearchResult(r).ok)
})

test('empreinte du corpus : index réutilisé à l’identique, invalidé si un passage change ; --max borne la liste', () => {
  const entries = entriesOf(CORPUS)
  assert.equal(buildIndex(entries), buildIndex(entries))
  const changed = entriesOf({ ...CORPUS, 'lots/AM-15.md': CORPUS['lots/AM-15.md'] + 'ajout\n' })
  assert.notEqual(corpusFingerprint(changed), corpusFingerprint(entries))
  assert.equal(rank('classement', entries, { max: 1 }).length, 1)
})

/** Les entrées d'un même texte dans un projet donné (AM-19). */
function inProject(project, path, text) {
  const artifact = makeArtifact({ producer: 'git', project, type: 'git.markdown', title: path, location: { path }, origin: { repository: 'o/r', commit: 'abc' }, text, bytes: Buffer.byteLength(text) })
  return passagesOf(artifact, text).map((passage) => ({ artifact, passage, freshness: 'confirmé' }))
}

test('bonus projet du lot (AM-19) : à scores égaux par ailleurs, le passage du projet de la fiche passe devant ; jamais seul', () => {
  const text = '# Note\n\nTexte sur le zorglub.\n'
  const entries = [...inProject('aaa', 'note.md', text.replace('Texte', 'Texte alpha')), ...inProject('zzz', 'note.md', text.replace('Texte', 'Texte bravo'))]
  const plain = rank('zorglub', entries, { max: 5 })
  assert.equal(plain[0].score, plain[1].score, 'scores égaux sans bonus')
  assert.equal(plain[0].passage.artifact_id, 'git:aaa:note.md', 'départage par identifiant')
  const ranked = rank('zorglub', entries, { project: 'zzz', max: 5 })
  assert.equal(ranked[0].passage.artifact_id, 'git:zzz:note.md')
  assert.deepEqual(ranked[0].reasons.at(-1), { criterion: 'projet du lot zzz', weight: PROJECT_WEIGHT, value: PROJECT_VALUE })
  assert.equal(ranked[0].score, plain[0].score + 2)
  assert.ok(ranked[1].reasons.every((r) => !r.criterion.startsWith('projet du lot')))
  assert.deepEqual(rank('xylophone', entries, { project: 'zzz' }), [], 'le bonus seul ne crée pas de résultat')
  assert.deepEqual(validateSearchResult(ranked[0]).errors, [])
})
