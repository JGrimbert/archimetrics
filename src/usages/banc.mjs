// LE BANC DE `usages-concernes` (AM-22) : chaque `<nom>.entree.json` d'un dossier de fixtures passe par le modèle, puis
// est comparée à `<nom>.attendu.json` (`{ attendues: [ref], exclues: [ref] }`). Rend, par fixture et en tout, le rappel
// (attendues trouvées), les exclues proposées (faux positifs) et la durée.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { concernes } from './concernes.mjs'
import { contexteNecessaire } from './prompt.mjs'
import { erreursEntree } from './schema.mjs'

export const BANC_SCHEMA = 'archimetrics.usages-concernes-banc/1'

const lireJson = (chemin) => JSON.parse(readFileSync(chemin, 'utf8'))

/** Les cas du banc : `{ nom, entree, attendu }`, triés par nom. */
export function casDuBanc(dir) {
  return readdirSync(dir).filter((f) => f.endsWith('.entree.json')).sort().map((f) => {
    const nom = f.slice(0, -'.entree.json'.length)
    const entree = lireJson(join(dir, f))
    const erreurs = erreursEntree(entree)
    if (erreurs.length) throw new Error(`fixture ${f} refusée : ${erreurs.join(' ; ')}`)
    return { nom, entree, attendu: lireJson(join(dir, `${nom}.attendu.json`)) }
  })
}

/** Les propositions d'une sortie notées contre l'attendu. */
export function noter(attendu, sortie) {
  const proposees = sortie.statut === 'ok' ? sortie.propositions.map((p) => p.ref) : []
  return {
    trouvees: attendu.attendues.filter((r) => proposees.includes(r)),
    manquees: attendu.attendues.filter((r) => !proposees.includes(r)),
    fauxPositifs: attendu.exclues.filter((r) => proposees.includes(r)),
  }
}

async function unCas({ nom, entree, attendu }, provider, { retries, now }) {
  const t0 = now()
  const { sortie } = await concernes(entree, provider, { retries })
  const note = noter(attendu, sortie)
  const ligne = {
    nom, sens: entree.sens, source: entree.source.id, candidats: entree.candidats.length, contexte: contexteNecessaire(entree), statut: sortie.statut,
    dureeMs: Math.round(now() - t0), attendues: attendu.attendues.length, exclues: attendu.exclues.length, ...note,
  }
  if (sortie.statut === 'ok') Object.assign(ligne, { essais: sortie.essais, propositions: sortie.propositions })
  else ligne.raison = sortie.raison
  return ligne
}

const part = (n, d) => (d ? Math.round((n / d) * 100) / 100 : null)

/**
 * Exécute le banc sur `dir` ; rend `{ code, sortie }` (code 3 si aucune fixture n'a reçu d'avis).
 * @param {string} dir
 * @param {import('../llm/provider.mjs').Provider | ((entree: object) => import('../llm/provider.mjs').Provider) & { model: string }} provider
 *   le fournisseur, ou sa fabrique par entrée (voir concernes)
 * @param {{ retries?: number, now?: () => number }} [o]
 */
export async function banc(dir, provider, { retries = 2, now = () => performance.now() } = {}) {
  const fixtures = []
  for (const cas of casDuBanc(dir)) fixtures.push(await unCas(cas, provider, { retries, now }))
  const somme = (f) => fixtures.reduce((s, x) => s + f(x), 0)
  const attendues = somme((x) => x.attendues)
  const trouvees = somme((x) => x.trouvees.length)
  const exclues = somme((x) => x.exclues)
  const fauxPositifs = somme((x) => x.fauxPositifs.length)
  const dureeMs = somme((x) => x.dureeMs)
  const sortie = {
    schema: BANC_SCHEMA,
    modele: provider.model,
    rappel: part(trouvees, attendues),
    trouvees,
    attendues,
    fauxPositifs,
    exclues,
    dureeMs,
    dureeMoyenneMs: fixtures.length ? Math.round(dureeMs / fixtures.length) : null,
    fixtures,
  }
  return { code: fixtures.some((x) => x.statut === 'ok') ? 0 : 3, sortie }
}

/** Le banc lisible (sans `--json`). */
export function bancTexte(s) {
  const lignes = [`banc usages-concernes (${s.modele}) : rappel ${s.trouvees}/${s.attendues} (${s.rappel}), faux positifs ${s.fauxPositifs}/${s.exclues}, ${s.dureeMs} ms, moyenne ${s.dureeMoyenneMs} ms par fixture`]
  for (const f of s.fixtures) {
    lignes.push(`- ${f.nom} (${f.sens}, ${f.candidats} candidats) : ${f.statut}, rappel ${f.trouvees.length}/${f.attendues}, faux positifs ${f.fauxPositifs.length}/${f.exclues}, ${f.dureeMs} ms${f.raison ? ` (${f.raison})` : ''}`)
    if (f.manquees.length) lignes.push(`    manquées : ${f.manquees.join(', ')}`)
    if (f.fauxPositifs.length) lignes.push(`    faux positifs : ${f.fauxPositifs.join(', ')}`)
    for (const p of f.propositions ?? []) lignes.push(`    · ${p.ref} : ${p.raison}`)
  }
  return lignes.join('\n')
}
