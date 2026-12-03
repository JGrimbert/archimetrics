// AM-16 : assemblage d'un paquet de contexte budgété — déterminisme, sélection explicite au-delà du budget, exclusions
// motivées (budget, doublon, score, périmé), traçabilité document:lignes, jetons estimés, contrat context-pack/1.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateContextPack } from '../../src/documents/contrats/index.mjs'
import { assemble, parseIds, renderPack, selectExplicit, summarizePack } from '../../src/documents/paquet/index.mjs'
import { entriesOf } from './corpus-factice.mjs'

const CORPUS = {
  'docs/budget.md': '# Budget\n\nLe budget du paquet compte les jetons estimés.\n\n## Dépassement\nUn dépassement du budget est signalé.\n',
  'docs/paquet.md': '# Paquet\n\nLe paquet garde la sélection explicite.\n\n## Exclusions\nChaque exclusion du paquet a un motif : budget.\n',
  'docs/long.md': `# Long\n\n${'budget '.repeat(400)}\n`,
  'docs/autre.md': '# Autre\n\nRien à voir.\n',
}
const SOURCES = Object.fromEntries(Object.entries(CORPUS).map(([k, v]) => [k, v.split('\n')]))
const MISSION = { project_id: 'factice', lot: 'AM-16', objective: 'Paquet budgété' }
const ENGINE = 'archimetrics-documents test'
const run = (opts) => assemble({ mission: MISSION, engineVersion: ENGINE, entries: entriesOf(CORPUS), ...opts })
const ids = (list) => list.map((e) => `${e.passage.artifact_id.replace('git:factice:', '')}:${e.passage.lines.join('-')}`)

test('mêmes entrées et mêmes sources → même manifeste, quel que soit l’ordre des passages', () => {
  const opts = { query: 'budget paquet', explicit: ['git:factice:docs/autre.md'], budget: 120 }
  const a = run(opts)
  const b = run(opts)
  const c = assemble({ mission: MISSION, engineVersion: ENGINE, entries: entriesOf(CORPUS).reverse(), ...opts })
  assert.deepEqual(b, a)
  assert.deepEqual(c.pack, a.pack)
  assert.equal(JSON.stringify(c.pack), JSON.stringify(a.pack))
  assert.ok(a.pack.included.length >= 2 && a.pack.excluded.length >= 1)
})

test('budget insuffisant : la sélection explicite reste incluse avec un overrun ; les résultats sont exclus pour budget', () => {
  const { pack } = run({ query: 'budget paquet', explicit: ['git:factice:docs/long.md'], budget: 50 })
  assert.equal(pack.included.length, 1)
  assert.equal(pack.included[0].explicit, true)
  assert.match(pack.included[0].reason, /sélection explicite \(git:factice:docs\/long\.md\)/)
  assert.ok(pack.budget.estimated.value > pack.budget.limit)
  assert.equal(pack.overruns.length, 1)
  assert.equal(pack.overruns[0].excess.value, pack.budget.estimated.value - 50)
  assert.equal(pack.overruns[0].excess.measure, 'estimé')
  const results = pack.excluded.filter((e) => e.reason === 'budget')
  assert.ok(results.length >= 3)
  assert.ok(pack.excluded.every((e) => e.reason === 'budget'))
  assert.deepEqual(validateContextPack(pack).errors, [])
})

test('plusieurs passages explicites : les dépassements additionnés égalent l’excès total', () => {
  const { pack } = run({ explicit: ['git:factice:docs/budget.md', 'git:factice:docs/paquet.md'], budget: 15 })
  assert.ok(pack.included.every((e) => e.explicit))
  const excess = pack.overruns.reduce((s, o) => s + o.excess.value, 0)
  assert.equal(excess, pack.budget.estimated.value - 15)
  assert.ok(pack.overruns.length >= 2)
})

test('les résultats entrent par rang tant que le budget tient, puis sont exclus pour budget', () => {
  const { pack } = run({ query: 'budget paquet', budget: 40 })
  const used = pack.included.reduce((s, e) => s + e.passage.tokens.value, 0)
  assert.equal(pack.budget.estimated.value, used)
  assert.ok(used <= 40)
  const ranks = pack.included.map((e) => Number(/n° (\d+)/.exec(e.reason)[1]))
  assert.deepEqual(ranks, ranks.map((_, i) => i + 1), 'rangs consécutifs depuis 1')
  assert.ok(pack.excluded.some((e) => e.reason === 'budget'))
  assert.equal(pack.overruns.length, 0)
})

test('chaque extrait inclus remonte à son document et à ses lignes ; le rendu texte les cite', () => {
  const { pack, texts } = run({ query: 'budget exclusion', explicit: ['git:factice:docs/autre.md:3'], budget: 4000 })
  assert.equal(texts.length, pack.included.length)
  pack.included.forEach((e, i) => {
    const path = e.passage.artifact_id.replace('git:factice:', '')
    const [from, to] = e.passage.lines
    assert.equal(texts[i], SOURCES[path].slice(from - 1, to).join('\n'), `${path}:${from}-${to}`)
  })
  const text = renderPack(pack, texts)
  for (const e of pack.included) assert.ok(text.includes(`## ${e.passage.artifact_id}:${e.passage.lines.join('-')}`))
  assert.match(text, /Rien à voir\./)
  assert.match(summarizePack(pack), /inclus/)
})

test('doublons : même content_hash qu’un passage gardé → exclu pour doublon (explicite ou résultat)', () => {
  const same = '# Note\n\nparagraphe budget partagé\n'
  const entries = entriesOf({ 'a.md': same, 'b.md': same, 'c.md': same })
  const pick = assemble({ mission: MISSION, engineVersion: ENGINE, entries, query: 'budget', explicit: ['git:factice:b.md'], budget: 1000 })
  assert.deepEqual(ids(pick.pack.included), ['b.md:1-3'])
  assert.deepEqual(pick.pack.excluded.map((e) => e.reason), ['doublon', 'doublon'])
  const search = assemble({ mission: MISSION, engineVersion: ENGINE, entries, query: 'budget', budget: 1000 })
  assert.deepEqual(ids(search.pack.included), ['a.md:1-3'])
  assert.deepEqual(ids(search.pack.excluded), ['b.md:1-3', 'c.md:1-3'])
  assert.ok(search.pack.excluded.every((e) => e.reason === 'doublon'))
})

test('source périmée : résultat exclu pour périmé ; sélection explicite gardée et signalée « à vérifier »', () => {
  const stale = entriesOf({ 'x.md': '# X\n\nbudget rarissime\n' }, { freshness: 'à vérifier' })
  const fresh = entriesOf({ 'y.md': '# Y\n\nbudget\n' })
  const base = { mission: MISSION, engineVersion: ENGINE, entries: [...stale, ...fresh], query: 'budget rarissime', budget: 1000 }
  const searched = assemble(base).pack
  assert.deepEqual(searched.excluded.map((e) => [e.passage.artifact_id, e.reason]), [['git:factice:x.md', 'périmé']])
  assert.deepEqual(ids(searched.included), ['y.md:1-3'])
  const chosen = assemble({ ...base, explicit: ['git:factice:x.md'] }).pack
  assert.equal(chosen.included[0].freshness, 'à vérifier')
  assert.equal(chosen.included[0].explicit, true)
  assert.match(summarizePack(chosen), /⚠ à vérifier/)
  assert.match(renderPack(chosen, ['']), /⚠ à vérifier/)
})

test('score : les résultats classés au-delà de max sont exclus pour score', () => {
  const { pack } = run({ query: 'budget paquet', budget: 100000, max: 2 })
  assert.equal(pack.included.length, 2)
  assert.ok(pack.excluded.length > 0 && pack.excluded.every((e) => e.reason === 'score'))
})

test('jetons toujours estimés caractères/4, measured à null ; manifeste valide avec engine_version', () => {
  const { pack } = run({ query: 'budget paquet dépassement', explicit: ['git:factice:docs/long.md'], budget: 200 })
  assert.deepEqual(validateContextPack(pack).errors, [])
  assert.equal(pack.engine_version, ENGINE)
  assert.equal(pack.budget.measured, null)
  assert.deepEqual(pack.budget.estimated.measure, 'estimé')
  assert.equal(pack.budget.estimated.method, 'caractères/4')
  const all = [...pack.included, ...pack.excluded].map((e) => e.passage.tokens)
  for (const t of [...all, ...pack.overruns.map((o) => o.excess)]) assert.deepEqual([t.measure, t.method], ['estimé', 'caractères/4'])
  assert.ok([...pack.included, ...pack.excluded].every((e) => !('text' in e.passage)), 'le manifeste ne porte pas le texte')
  assert.deepEqual(pack.mission, { project_id: 'factice', lot: 'AM-16', objective: 'Paquet budgété' })
})

test('sélection explicite : artefact entier, lignes recoupées, pointeur ; identifiant inconnu signalé dans missing', () => {
  const entries = entriesOf(CORPUS)
  const pick = (list) => selectExplicit(list, entries)
  assert.equal(pick(['git:factice:docs/budget.md']).selected.length, 2)
  assert.deepEqual(pick(['git:factice:docs/budget.md:6']).selected.map((s) => s.entry.passage.lines), [[5, 6]])
  assert.deepEqual(pick(['git:factice:docs/budget.md:1-99', 'git:factice:docs/budget.md']).selected.length, 2, 'pas de double prise')
  assert.deepEqual(pick(['nulle:part', 'git:factice:docs/budget.md#/x']).missing, ['nulle:part', 'git:factice:docs/budget.md#/x'])
  const json = entriesOf({ 'r.json': '{"a":1,"b":{"c":2}}' })
  assert.equal(selectExplicit(['git:factice:r.json#/b'], json).selected[0].entry.passage.pointer, '/b')
  const { missing, pack } = assemble({ mission: MISSION, engineVersion: ENGINE, entries, explicit: ['inconnu'], budget: 10 })
  assert.deepEqual(missing, ['inconnu'])
  assert.equal(pack.included.length, 0)
  assert.deepEqual(parseIds(' a, b ,,a '), ['a', 'b'])
})

test('remplissage continu (AM-19) : un résultat trop gros exclu pour budget n’arrête pas les suivants qui tiennent', () => {
  const docs = { 'gros.md': `# Zorglub\n\nzorglub ${'mot '.repeat(300)}\n`, 'petit.md': '# Note\n\nzorglub\n' }
  const opts = { mission: MISSION, engineVersion: ENGINE, query: 'zorglub', budget: 50 }
  const a = assemble({ ...opts, entries: entriesOf(docs) })
  const rankOf = (e) => Number(/n° (\d+)/.exec(e.reason)?.[1] ?? 0)
  assert.deepEqual(a.pack.excluded.map((e) => [e.passage.artifact_id, e.reason]), [['git:factice:gros.md', 'budget']])
  assert.deepEqual(ids(a.pack.included), ['petit.md:1-3'])
  assert.equal(rankOf(a.pack.included[0]), 2, 'le rang 2 entre après le rang 1 exclu')
  assert.ok(a.pack.budget.estimated.value <= 50)
  assert.deepEqual(validateContextPack(a.pack).errors, [])
  const b = assemble({ ...opts, entries: entriesOf(docs).reverse() })
  assert.equal(JSON.stringify(b.pack), JSON.stringify(a.pack), 'déterministe')
})
