// RENDUS D'UN PAQUET (AM-16) : le résumé lisible (inclus, exclus par motif, dépassements, budget estimé) et le texte
// assemblé (chaque extrait précédé de `document:lignes`). Le texte des documents est recopié, jamais interprété.

import { locate } from './selection.mjs'

const countBy = (list, key) => {
  const out = {}
  for (const x of list) out[x[key]] = (out[x[key]] ?? 0) + 1
  return out
}

/**
 * Résumé lisible d'un paquet.
 * @param {object} pack manifeste `archi.doc.context-pack/1`
 * @param {{ missing?: string[], unread?: object[], invalid?: string[], query?: string|null,
 *   referencesMissing?: string[], ficheMissing?: string|null }} [notes] `query` : requête effective (AM-19)
 */
export function summarizePack(pack, { missing = [], unread = [], invalid = [], query = null, referencesMissing = [], ficheMissing = null } = {}) {
  const { limit, estimated } = pack.budget
  const reasons = Object.entries(countBy(pack.excluded, 'reason')).map(([r, n]) => `${r} ${n}`).join(', ')
  const lines = [
    `Paquet ${pack.mission.project_id}${pack.mission.lot ? ` · ${pack.mission.lot}` : ''} : ${pack.included.length} passage(s) inclus, ${pack.excluded.length} exclu(s)${reasons ? ` (${reasons})` : ''}`,
    `Budget : ${estimated.value} / ${limit} jetons (${estimated.measure}, ${estimated.method})`,
  ]
  if (query) lines.push(`Requête : « ${query} »`)
  if (ficheMissing) lines.push(`  ⚠ fiche ${ficheMissing} introuvable dans l'inventaire : requête non dérivée`)
  for (const e of pack.included) {
    const fresh = e.freshness === 'confirmé' ? '' : `  ⚠ ${e.freshness}`
    lines.push(`  + ${locate(e.passage)}  ${e.passage.tokens.value} j  ${e.reason}${fresh}`)
  }
  for (const o of pack.overruns) lines.push(`  ⚠ dépassement de ${o.excess.value} jetons : ${o.reason}`)
  if (missing.length) lines.push(`  ⚠ sélection introuvable : ${missing.join(', ')}`)
  if (referencesMissing.length) lines.push(`  ⚠ référence(s) de la fiche introuvable(s) : ${referencesMissing.join(', ')}`)
  if (unread.length) lines.push(`  ⚠ ${unread.length} source(s) non relue(s) : ${unread.map((u) => u.artifact_id).join(', ')}`)
  if (invalid.length) lines.push(`  ✗ manifeste invalide : ${invalid.join(' ; ')}`)
  return lines.join('\n')
}

/**
 * Texte assemblé du paquet : un bloc par passage inclus, dans l'ordre du manifeste.
 * @param {object} pack manifeste
 * @param {string[]} texts textes des passages inclus, même ordre que `pack.included`
 */
export function renderPack(pack, texts) {
  const head = [`# Paquet de contexte — ${pack.mission.project_id}${pack.mission.lot ? ` · ${pack.mission.lot}` : ''}`]
  if (pack.mission.objective) head.push(`Objectif : ${pack.mission.objective}`)
  head.push(`Budget : ${pack.budget.estimated.value} / ${pack.budget.limit} jetons (${pack.budget.estimated.measure}, ${pack.budget.estimated.method})`)
  const blocks = pack.included.map((e, i) => {
    const section = e.passage.section.length ? ` — § ${e.passage.section.join(' › ')}` : ''
    const fresh = e.freshness === 'confirmé' ? '' : ` — ⚠ ${e.freshness}`
    return `## ${locate(e.passage)}${section}${fresh}\n(${e.reason})\n\n${texts[i] ?? ''}`
  })
  return [head.join('\n'), ...blocks].join('\n\n') + '\n'
}
