// LES CANDIDATS CONCERNÉS (AM-22) : un appel `completeJson` (schéma + contrôle des refs, réessais), puis une sortie
// `archimetrics.usages-concernes/1`. Repli nommé, jamais distant : fournisseur injoignable ou délai dépassé →
// `indisponible`, réponse invalide après les réessais → `invalide` ; code 3 dans les deux cas. Une liste vide est un avis.

import { completeJson } from '../llm/index.mjs'
import { messagesUsages } from './prompt.mjs'
import { controle, PROPOSITIONS_MAX, REPONSE, SORTIE_SCHEMA } from './schema.mjs'

export const CODE_REPLI = 3

const repli = (statut, raison, extra = {}) => ({ code: CODE_REPLI, sortie: { schema: SORTIE_SCHEMA, statut, raison, ...extra } })

/**
 * Les candidats de `entree` (`archiforge.liens-locaux/1`, déjà contrôlée) concernés par sa source, selon `provider`.
 * @param {object} entree
 * @param {import('../llm/provider.mjs').Provider | ((entree: object) => import('../llm/provider.mjs').Provider)} fournir
 *   le fournisseur, ou la fabrique qui le règle d'après l'entrée (fenêtre de contexte)
 * @param {{ retries?: number }} [o]
 * @returns {Promise<{ code: number, sortie: object }>}
 */
export async function concernes(entree, fournir, { retries = 2 } = {}) {
  const provider = typeof fournir === 'function' ? fournir(entree) : fournir
  let res
  try {
    res = await completeJson(provider, messagesUsages(entree), { schema: REPONSE, check: controle(entree), retries })
  } catch (e) {
    return repli('indisponible', `${provider.name} (${provider.baseUrl}) : ${e.message}`)
  }
  const essais = res.attempts.length
  if (!res.ok) {
    const dernieres = res.attempts.at(-1)?.errors ?? []
    return repli('invalide', `réponse invalide après ${essais} essai(s) : ${dernieres.slice(0, 5).join(' ; ')}`, { essais })
  }
  const sortie = {
    schema: SORTIE_SCHEMA,
    statut: 'ok',
    source: entree.source.id,
    sens: entree.sens,
    modele: provider.model,
    dureeMs: res.durationMs,
    essais,
    propositions: res.value.propositions.slice(0, PROPOSITIONS_MAX).map(({ ref, raison }) => ({ ref, raison: raison.trim() })),
  }
  return { code: 0, sortie }
}

/** La sortie lisible (sans `--json`). */
export function concernesTexte(sortie) {
  if (sortie.statut !== 'ok') return `usages-concernes ${sortie.statut} : ${sortie.raison}`
  const lignes = [`candidats concernés par ${sortie.source} (sens ${sortie.sens}, ${sortie.modele}, ${sortie.dureeMs} ms, ${sortie.essais} essai(s))`]
  if (!sortie.propositions.length) lignes.push('  aucun')
  for (const p of sortie.propositions) lignes.push(`- ${p.ref} : ${p.raison}`)
  return lignes.join('\n')
}
