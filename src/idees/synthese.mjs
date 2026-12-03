// LA SYNTHÈSE D'UN DOSSIER (AM-20) : un appel `completeJson` (schéma + contrôle de cohérence, réessais), puis une sortie
// `archimetrics.idees-synthese/1`. Repli nommé, jamais distant : fournisseur injoignable ou délai dépassé → `indisponible`,
// réponse invalide après les réessais → `invalide` ; code 3 dans les deux cas. L'avis n'est jamais bloquant.

import { completeJson } from '../llm/index.mjs'
import { messagesSynthese } from './prompt.mjs'
import { controle, REPONSE, SYNTHESE_SCHEMA } from './schema.mjs'

export const CODE_REPLI = 3

const repli = (statut, raison, extra = {}) => ({ code: CODE_REPLI, sortie: { schema: SYNTHESE_SCHEMA, statut, raison, ...extra } })

/**
 * Synthétise `dossier` (`archi.idee-dossier/1`, déjà lu et contrôlé) avec `provider`.
 * @param {object} dossier
 * @param {import('../llm/provider.mjs').Provider} provider
 * @param {{ retries?: number }} [o]
 * @returns {Promise<{ code: number, sortie: object }>}
 */
export async function synthetiser(dossier, provider, { retries = 2 } = {}) {
  let res
  try {
    res = await completeJson(provider, messagesSynthese(dossier), { schema: REPONSE, check: controle(dossier), retries })
  } catch (e) {
    return repli('indisponible', `${provider.name} (${provider.baseUrl}) : ${e.message}`)
  }
  const essais = res.attempts.length
  if (!res.ok) {
    const dernieres = res.attempts.at(-1)?.errors ?? []
    return repli('invalide', `réponse invalide après ${essais} essai(s) : ${dernieres.slice(0, 5).join(' ; ')}`, { essais })
  }
  const sortie = {
    schema: SYNTHESE_SCHEMA,
    statut: 'ok',
    pivot: dossier.pivot.id,
    modele: provider.model,
    dureeMs: res.durationMs,
    essais,
    ...res.value,
  }
  return { code: 0, sortie }
}

/** Le verdict de la paire pivot ↔ `id` dans une synthèse ; à défaut de paire, l'appartenance au groupe. */
export function verdictPivot(sortie, pivot, id) {
  const paire = (sortie.paires ?? []).find((p) => (p.a === pivot && p.b === id) || (p.a === id && p.b === pivot))
  if (paire) return paire.verdict
  return (sortie.groupe ?? []).includes(id) ? 'même-sujet' : 'distincts'
}

/** La synthèse lisible (sans `--json`). */
export function syntheseTexte(sortie) {
  if (sortie.statut !== 'ok') return `synthèse ${sortie.statut} : ${sortie.raison}`
  const lignes = [`synthèse de ${sortie.pivot} (${sortie.modele}, ${sortie.dureeMs} ms, ${sortie.essais} essai(s))`]
  for (const p of sortie.paires) lignes.push(`  ${p.verdict.padEnd(10)} ${p.a} ↔ ${p.b} : ${p.raison}`)
  lignes.push(`groupe : ${sortie.groupe.join(', ') || '—'}`, '', `# ${sortie.titre}`, '', sortie.texte)
  if (sortie.ancrages.length) lignes.push('', 'ancrages :', ...sortie.ancrages.map((a) => `- ${a}`))
  if (sortie.questions.length) lignes.push('', 'questions :', ...sortie.questions.map((q) => `- ${q}`))
  return lignes.join('\n')
}
