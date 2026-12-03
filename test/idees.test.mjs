import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, test } from 'node:test'
import { validate } from '../src/schema.mjs'
import { noter } from '../src/idees/banc.mjs'
import { runIdeesSynthese } from '../src/idees/cli.mjs'
import { reduireDossier } from '../src/idees/prompt.mjs'
import { REPONSE, SYNTHESE_SCHEMA } from '../src/idees/schema.mjs'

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

const FIXTURES = new URL('./fixtures/idees/', import.meta.url)
const lire = (nom) => JSON.parse(readFileSync(new URL(nom, FIXTURES), 'utf8'))
const MIXTE = 'test/fixtures/idees/mixte-remplissage.dossier.json'
const dossier = lire('mixte-remplissage.dossier.json')
const [pivot, doublon, autre] = [dossier.pivot.id, dossier.voisines[0].id, dossier.voisines[1].id]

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

const reponse = (extra = {}) => ({
  paires: [
    { a: pivot, b: doublon, verdict: 'même-sujet', raison: 'même texte' },
    { a: pivot, b: autre, verdict: 'distincts', raison: 'autre module' },
  ],
  groupe: [doublon],
  titre: 'Remplissage du budget au-delà du premier passage trop gros',
  texte: 'Le paquet remplit par rang et s’arrête au premier passage trop gros.',
  ancrages: [],
  questions: ['Sauter les gros passages ou les couper ?'],
  ...extra,
})

async function lancer(argv, fetch) {
  const sorties = []
  const code = await runIdeesSynthese(argv, { fetch, print: (s) => sorties.push(s), lireEntree: () => readFileSync(MIXTE, 'utf8') })
  return { code, sortie: sorties.length ? JSON.parse(sorties.join('\n')) : null }
}

test('réponse factice valide : sortie conforme à archimetrics.idees-synthese/1', async () => {
  const fetch = fauxOllama(reponse())
  const { code, sortie } = await lancer([MIXTE, '--json'], fetch)
  assert.equal(code, 0)
  assert.equal(sortie.schema, SYNTHESE_SCHEMA)
  assert.equal(sortie.statut, 'ok')
  assert.equal(sortie.pivot, pivot)
  assert.equal(sortie.essais, 1)
  const { schema, statut, pivot: p, modele, dureeMs, essais, ...corps } = sortie
  assert.deepEqual(validate(REPONSE, corps), [])
  assert.deepEqual(corps.groupe, [doublon])
  assert.equal(fetch.urls.length, 1)
})

test('dossier lu sur l’entrée standard (-) ; prompt réduit aux titres, textes, ancrages, mots', async () => {
  const { code } = await lancer(['-', '--json'], fauxOllama(reponse()))
  assert.equal(code, 0)
  const r = reduireDossier(dossier)
  assert.deepEqual(Object.keys(r.voisines[0]).sort(), ['ancrages', 'id', 'motsPartagesAvecLePivot', 'texte', 'titre'])
  assert.equal('matrice' in r, false)
})

test('ancrage inventé : rejet, réessais, puis invalide code 3', async () => {
  const fetch = fauxOllama(reponse({ ancrages: ['src/invente.mjs:12'] }))
  const { code, sortie } = await lancer([MIXTE, '--json', '--retries', '2'], fetch)
  assert.equal(code, 3)
  assert.equal(sortie.statut, 'invalide')
  assert.equal(sortie.essais, 3)
  assert.match(sortie.raison, /ancrage « src\/invente\.mjs:12 » absent du dossier/)
  assert.equal(fetch.urls.length, 3)
})

test('id inconnu rejeté, puis réponse corrigée acceptée au réessai', async () => {
  const fausse = reponse({ groupe: ['20990101-0000-inconnue'] })
  const { code, sortie } = await lancer([MIXTE, '--json'], fauxOllama(fausse, reponse()))
  assert.equal(code, 0)
  assert.equal(sortie.essais, 2)
  const { sortie: rejet } = await lancer([MIXTE, '--json', '--retries', '1'], fauxOllama(fausse))
  assert.equal(rejet.statut, 'invalide')
  assert.match(rejet.raison, /id « 20990101-0000-inconnue » absent du dossier/)
})

test('fournisseur injoignable : indisponible code 3, aucun appel distant tenté', async () => {
  const fetch = fauxOllama(new Error('connect ECONNREFUSED 127.0.0.1:11434'))
  const { code, sortie } = await lancer([MIXTE, '--json'], fetch)
  assert.equal(code, 3)
  assert.equal(sortie.statut, 'indisponible')
  assert.match(sortie.raison, /ECONNREFUSED/)
  assert.ok(fetch.urls.length >= 1)
  for (const url of fetch.urls) assert.match(url, /^http:\/\/127\.0\.0\.1:11434\//)
})

test('--allow-remote refusé par la sous-commande, sans appel', async () => {
  const fetch = fauxOllama(reponse())
  const { code, sortie } = await lancer([MIXTE, '--json', '--allow-remote'], fetch)
  assert.equal(code, 2)
  assert.equal(sortie, null)
  assert.equal(fetch.urls.length, 0)
  const { code: inconnue } = await lancer([MIXTE, '--base-url', 'https://exemple.com'], fetch)
  assert.equal(inconnue, 2, 'pas d’adresse de fournisseur réglable')
  assert.equal(fetch.urls.length, 0)
})

test('dossier illisible ou d’un autre schéma : code 2', async () => {
  const sorties = []
  const code = await runIdeesSynthese(['-'], { fetch: fauxOllama(reponse()), print: (s) => sorties.push(s), lireEntree: () => '{"schema":"autre"}' })
  assert.equal(code, 2)
  assert.equal(sorties.length, 0)
})

test('banc : part de verdicts justes et durée par dossier', async () => {
  const { code, sortie } = await lancer(['--banc', 'test/fixtures/idees/', '--json'], fauxOllama(reponse()))
  assert.equal(code, 0)
  assert.equal(sortie.schema, 'archimetrics.idees-synthese-banc/1')
  assert.equal(sortie.dossiers.length, 6)
  const mixte = sortie.dossiers.find((d) => d.nom === 'mixte-remplissage')
  assert.deepEqual([mixte.statut, mixte.justes, mixte.total], ['ok', 2, 2])
  assert.equal(typeof mixte.dureeMs, 'number')
  // La réponse factice ne vaut que pour le dossier mixte : les autres dossiers la rejettent (ids absents).
  assert.equal(sortie.dossiers.filter((d) => d.statut === 'invalide').length, 5)
  assert.equal(sortie.justes, 2)
})

test('noter : « liés » vaut « distincts » ; même-sujet ⇔ groupe attendu', () => {
  const sortie = { statut: 'ok', paires: [{ a: doublon, b: pivot, verdict: 'liés' }], groupe: [] }
  const notes = noter(dossier, { groupe: [doublon] }, sortie)
  assert.deepEqual(notes.map((n) => [n.verdict, n.juste]), [['liés', false], ['distincts', true]])
})
