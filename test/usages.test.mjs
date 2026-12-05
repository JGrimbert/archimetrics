import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, test } from 'node:test'
import { validate } from '../src/schema.mjs'
import { noter } from '../src/usages/banc.mjs'
import { runUsagesConcernes } from '../src/usages/cli.mjs'
import { messagesUsages } from '../src/usages/prompt.mjs'
import { REPONSE, SORTIE_SCHEMA } from '../src/usages/schema.mjs'

// AUCUN APPEL À OLLAMA : le `fetch` global est piégé ; chaque exécution reçoit un faux `fetch` (fournisseur factice).
let globalCalls = 0
const realFetch = globalThis.fetch
globalThis.fetch = async () => {
  globalCalls++
  throw new Error('réseau interdit dans les tests')
}
after(() => {
  globalThis.fetch = realFetch
  assert.equal(globalCalls, 0, 'le fetch global n’a jamais été appelé')
})

const DIR = 'test/fixtures/usages/'
const CAS = `${DIR}cas-noter-une-idee.entree.json`
const IDEE = `${DIR}idee-refus-voisine.entree.json`
const lire = (f) => JSON.parse(readFileSync(f, 'utf8'))

/** Un faux `fetch` Ollama : note les URL, rend dans l'ordre les contenus donnés (une Error : levée). */
function fauxOllama(...contenus) {
  const urls = []
  const fn = async (url) => {
    urls.push(url)
    const c = contenus[Math.min(urls.length - 1, contenus.length - 1)]
    if (c instanceof Error) throw c
    const text = JSON.stringify({ message: { role: 'assistant', content: typeof c === 'string' ? c : JSON.stringify(c) } })
    return { ok: true, status: 200, text: async () => text }
  }
  fn.urls = urls
  return fn
}

const props = (...refs) => ({ propositions: refs.map((ref) => ({ ref, raison: `même besoin que la source (${ref})` })) })

async function lancer(argv, fetch, entree = null) {
  const sorties = []
  const erreurs = []
  const deps = { fetch, print: (s) => sorties.push(s), erreur: (s) => erreurs.push(s), lireEntree: () => (typeof entree === 'string' ? entree : JSON.stringify(entree)) }
  const code = await runUsagesConcernes(argv, deps)
  return { code, sortie: sorties.length ? JSON.parse(sorties.join('\n')) : null, erreurs: erreurs.join('\n') }
}

function conforme(sortie, entree) {
  assert.equal(sortie.schema, SORTIE_SCHEMA)
  assert.equal(sortie.statut, 'ok')
  assert.equal(sortie.source, entree.source.id)
  assert.equal(sortie.sens, entree.sens)
  for (const k of ['modele', 'dureeMs', 'essais']) assert.ok(k in sortie, k)
  assert.deepEqual(validate(REPONSE, { propositions: sortie.propositions }), [])
}

test('réponse factice valide, sens cas : sortie conforme à archimetrics.usages-concernes/1', async () => {
  const entree = lire(CAS)
  const fetch = fauxOllama(props('20261201-1500-agent-idees', '20261203-1338-refus-idee-voisine-au-co'))
  const { code, sortie } = await lancer([CAS, '--json'], fetch)
  assert.equal(code, 0)
  conforme(sortie, entree)
  assert.deepEqual(sortie.propositions.map((p) => p.ref), ['20261201-1500-agent-idees', '20261203-1338-refus-idee-voisine-au-co'])
  assert.equal(sortie.essais, 1)
  assert.equal(fetch.urls.length, 1)
})

test('réponse factice valide, sens idee, entrée standard (-) ; liste vide = avis (code 0)', async () => {
  const entree = lire(IDEE)
  const { code, sortie } = await lancer(['-', '--json'], fauxOllama(props('cas-noter-une-idee')), entree)
  assert.equal(code, 0)
  conforme(sortie, entree)
  const vide = await lancer(['-', '--json'], fauxOllama(props()), entree)
  assert.equal(vide.code, 0)
  assert.deepEqual(vide.sortie.propositions, [])
})

test('au plus 10 propositions, dans l’ordre rendu ; prompt : une ligne par candidat et la consigne', async () => {
  const entree = lire(CAS)
  const refs = entree.candidats.map((c) => c.ref).slice(0, 12)
  const { sortie } = await lancer([CAS, '--json'], fauxOllama(props(...refs)))
  assert.deepEqual(sortie.propositions.map((p) => p.ref), refs.slice(0, 10))
  const [sys, user] = messagesUsages(entree)
  assert.match(sys.content, /un mot commun ne suffit pas/i)
  for (const c of entree.candidats) assert.ok(user.content.includes(`${c.ref} · ${c.titre}`), c.ref)
})

test('fenêtre de contexte réglée sur la taille du prompt (num_ctx envoyé à Ollama)', async () => {
  const corps = []
  const fetch = async (url, init) => {
    corps.push(JSON.parse(init.body))
    return { ok: true, status: 200, text: async () => JSON.stringify({ message: { content: JSON.stringify(props()) } }) }
  }
  await lancer([IDEE, '--json'], fetch)
  await lancer([`${DIR}cas-noter-une-idee-100.entree.json`, '--json'], fetch)
  assert.equal(corps[0].options.num_ctx, 4096)
  assert.equal(corps[0].options.num_predict, 1536, 'sortie bornée (boucle du modèle constatée au banc)')
  assert.ok(corps[1].options.num_ctx >= 12288, `num_ctx ${corps[1].options.num_ctx}`)
  assert.equal(corps[1].options.num_ctx % 4096, 0)
})

test('ref hors des candidats : rejet, réessais, puis invalide code 3', async () => {
  const fetch = fauxOllama(props('20990101-0000-inventee'))
  const { code, sortie } = await lancer([CAS, '--json', '--retries', '2'], fetch)
  assert.equal(code, 3)
  assert.equal(sortie.statut, 'invalide')
  assert.equal(sortie.essais, 3)
  assert.match(sortie.raison, /« 20990101-0000-inventee » absente des candidats/)
  assert.equal(fetch.urls.length, 3)
})

test('ref en double ou raison vide : rejet ; réponse corrigée acceptée au réessai', async () => {
  const double = props('cas-noter-une-idee', 'cas-noter-une-idee')
  const { code, sortie } = await lancer([IDEE, '--json', '--retries', '1'], fauxOllama(double))
  assert.equal(code, 3)
  assert.equal(sortie.statut, 'invalide')
  assert.match(sortie.raison, /en double/)
  const vide = { propositions: [{ ref: 'cas-noter-une-idee', raison: '  ' }] }
  const rejet = await lancer([IDEE, '--json', '--retries', '0'], fauxOllama(vide))
  assert.match(rejet.sortie.raison, /raison : vide/)
  const repris = await lancer([IDEE, '--json'], fauxOllama(double, props('cas-noter-une-idee')))
  assert.equal(repris.code, 0)
  assert.equal(repris.sortie.essais, 2)
})

test('fournisseur injoignable : indisponible code 3, aucun appel distant tenté', async () => {
  const fetch = fauxOllama(new Error('connect ECONNREFUSED 127.0.0.1:11434'))
  const { code, sortie } = await lancer([CAS, '--json'], fetch)
  assert.equal(code, 3)
  assert.deepEqual(Object.keys(sortie).sort(), ['raison', 'schema', 'statut'])
  assert.equal(sortie.statut, 'indisponible')
  assert.match(sortie.raison, /ECONNREFUSED/)
  assert.ok(fetch.urls.length >= 1)
  for (const url of fetch.urls) assert.match(url, /^http:\/\/127\.0\.0\.1:11434\//)
})

test('--allow-remote refusé avec le code 2, sans appel ; pas d’adresse réglable', async () => {
  const fetch = fauxOllama(props())
  const { code, sortie, erreurs } = await lancer([CAS, '--json', '--allow-remote'], fetch)
  assert.equal(code, 2)
  assert.equal(sortie, null)
  assert.match(erreurs, /--allow-remote refusé/)
  const { code: inconnue } = await lancer([CAS, '--base-url', 'https://exemple.com'], fetch)
  assert.equal(inconnue, 2)
  assert.equal(fetch.urls.length, 0)
})

const base = () => lire(CAS)
const INVALIDES = [
  ['sens inconnu', (e) => { e.sens = 'plan' }, /sens « plan » inconnu/],
  ['sorte hors du sens', (e) => { e.candidats[0].sorte = 'cas' }, /sorte « cas » hors du sens « cas »/],
  ['sorte lot en sens idee', (e) => { e.sens = 'idee' }, /sorte « idee » hors du sens « idee »/],
  ['ref en double', (e) => { e.candidats[1].ref = e.candidats[0].ref }, /en double/],
  ['aucun candidat', (e) => { e.candidats = [] }, /aucun candidat/],
  ['plus de 200 candidats', (e) => { e.candidats = Array.from({ length: 201 }, (_, i) => ({ ref: `r${i}`, sorte: 'idee', titre: 't', resume: '' })) }, /201 \(au plus 200/],
  ['résumé trop long', (e) => { e.candidats[0].resume = 'x'.repeat(301) }, /resume de 301 caractères \(au plus 300/],
  ['JSON illisible', () => '{', /entrée illisible/],
]

for (const [nom, gate, motif] of INVALIDES) {
  test(`entrée invalide (${nom}) : code 2, nommé, sans appel`, async () => {
    const e = base()
    const entree = gate(e) ?? e
    const fetch = fauxOllama(props())
    const { code, sortie, erreurs } = await lancer(['-', '--json'], fetch, entree)
    assert.equal(code, 2)
    assert.equal(sortie, null)
    assert.match(erreurs, motif)
    assert.equal(fetch.urls.length, 0)
  })
}

test('banc : rappel, faux positifs et durée par fixture et en tout', async () => {
  const fetch = fauxOllama(props('cas-noter-une-idee', 'cas-theme-sombre'))
  const { code, sortie } = await lancer(['--banc', DIR, '--json'], fetch)
  assert.equal(code, 0)
  assert.equal(sortie.schema, 'archimetrics.usages-concernes-banc/1')
  assert.ok(sortie.fixtures.length >= 6)
  assert.ok(sortie.fixtures.some((f) => f.candidats >= 95 && f.candidats <= 110), 'une fixture à 100 candidats environ')
  const refus = sortie.fixtures.find((f) => f.nom === 'idee-refus-voisine')
  assert.deepEqual([refus.statut, refus.trouvees, refus.fauxPositifs], ['ok', ['cas-noter-une-idee'], ['cas-theme-sombre']])
  assert.equal(typeof refus.dureeMs, 'number')
  // La réponse factice ne vaut que pour les fixtures de sens idee : celles de sens cas la rejettent (refs absentes).
  assert.ok(sortie.fixtures.filter((f) => f.sens === 'cas').every((f) => f.statut === 'invalide'))
  for (const k of ['rappel', 'trouvees', 'attendues', 'fauxPositifs', 'exclues', 'dureeMs']) assert.ok(k in sortie, k)
})

test('noter : attendues trouvées, manquées, exclues proposées ; repli = rien de proposé', () => {
  const attendu = { attendues: ['a', 'b'], exclues: ['x'] }
  assert.deepEqual(noter(attendu, { statut: 'ok', propositions: [{ ref: 'a' }, { ref: 'x' }] }), { trouvees: ['a'], manquees: ['b'], fauxPositifs: ['x'] })
  assert.deepEqual(noter(attendu, { statut: 'indisponible' }), { trouvees: [], manquees: ['a', 'b'], fauxPositifs: [] })
})
