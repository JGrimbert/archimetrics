// LE BANC DE LA SYNTHÈSE (AM-20) : chaque `<nom>.dossier.json` d'un dossier de fixtures est synthétisé, puis comparé à
// `<nom>.attendu.json` (`{ groupe: [ids des voisines du même sujet que le pivot] }`). Un verdict pivot ↔ voisine est juste
// si « même-sujet » ⇔ voisine du groupe attendu (« liés » et « distincts » valent l'un pour l'autre). Rend la part de
// verdicts justes et la durée par dossier.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { synthetiser, verdictPivot } from './synthese.mjs'

export const BANC_SCHEMA = 'archimetrics.idees-synthese-banc/1'

const lireJson = (chemin) => JSON.parse(readFileSync(chemin, 'utf8'))

/** Les cas du banc : `{ nom, dossier, attendu }`, triés par nom. */
export function casDuBanc(dir) {
  return readdirSync(dir).filter((f) => f.endsWith('.dossier.json')).sort().map((f) => {
    const nom = f.slice(0, -'.dossier.json'.length)
    return { nom, dossier: lireJson(join(dir, f)), attendu: lireJson(join(dir, `${nom}.attendu.json`)) }
  })
}

/** Les verdicts pivot ↔ voisine d'une synthèse, notés contre l'attendu. */
export function noter(dossier, attendu, sortie) {
  const pivot = dossier.pivot.id
  return dossier.voisines.map(({ id }) => {
    const verdict = sortie.statut === 'ok' ? verdictPivot(sortie, pivot, id) : null
    const attenduMeme = attendu.groupe.includes(id)
    return { id, attendu: attenduMeme ? 'même-sujet' : 'liés | distincts', verdict, juste: verdict !== null && (verdict === 'même-sujet') === attenduMeme }
  })
}

async function unCas({ nom, dossier, attendu }, provider, { retries, now }) {
  const t0 = now()
  const { sortie } = await synthetiser(dossier, provider, { retries })
  const verdicts = noter(dossier, attendu, sortie)
  const ligne = { nom, pivot: dossier.pivot.id, statut: sortie.statut, dureeMs: Math.round(now() - t0), justes: verdicts.filter((v) => v.juste).length, total: verdicts.length, verdicts }
  if (sortie.statut === 'ok') Object.assign(ligne, { essais: sortie.essais, titre: sortie.titre, texte: sortie.texte, questions: sortie.questions })
  else ligne.raison = sortie.raison
  return ligne
}

/**
 * Exécute le banc sur `dir` ; rend `{ code, sortie }` (code 3 si aucun dossier n'a pu être synthétisé).
 * @param {string} dir
 * @param {import('../llm/provider.mjs').Provider} provider
 * @param {{ retries?: number, now?: () => number }} [o]
 */
export async function banc(dir, provider, { retries = 2, now = () => performance.now() } = {}) {
  const dossiers = []
  for (const cas of casDuBanc(dir)) dossiers.push(await unCas(cas, provider, { retries, now }))
  const justes = dossiers.reduce((s, d) => s + d.justes, 0)
  const total = dossiers.reduce((s, d) => s + d.total, 0)
  const dureeMs = dossiers.reduce((s, d) => s + d.dureeMs, 0)
  const sortie = {
    schema: BANC_SCHEMA,
    modele: provider.model,
    justes,
    total,
    part: total ? Math.round((justes / total) * 100) / 100 : null,
    dureeMs,
    dureeMoyenneMs: dossiers.length ? Math.round(dureeMs / dossiers.length) : null,
    dossiers,
  }
  return { code: dossiers.some((d) => d.statut === 'ok') ? 0 : 3, sortie }
}

/** Le banc lisible (sans `--json`). */
export function bancTexte(s) {
  const lignes = [`banc idees-synthese (${s.modele}) : ${s.justes}/${s.total} verdicts justes (part ${s.part}), ${s.dureeMs} ms, moyenne ${s.dureeMoyenneMs} ms par dossier`]
  for (const d of s.dossiers) {
    lignes.push(`- ${d.nom} : ${d.statut}, ${d.justes}/${d.total}, ${d.dureeMs} ms${d.raison ? ` (${d.raison})` : ''}`)
    for (const v of d.verdicts.filter((x) => !x.juste)) lignes.push(`    faux : ${v.id} → ${v.verdict ?? '—'} (attendu ${v.attendu})`)
  }
  return lignes.join('\n')
}
