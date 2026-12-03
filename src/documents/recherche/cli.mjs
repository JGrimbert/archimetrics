// COMMANDE `archimetrics chercher [<requête>] [--root .] [--archi <dossier>] [--depot <dossier>]… [--lot <id>] [--max n] [--json]` (AM-15) :
// la liste lisible (rang, score, document:lignes, raisons) ou le JSON des résultats `archi.doc.search-result/1`.

import { validateSearchResult } from '../contrats/index.mjs'
import { depotsOf } from '../inventaire/cli.mjs'
import { search } from './index.mjs'

const VALUED = ['root', 'archi', 'depot', 'lot', 'max']

function option(argv, name) {
  const i = argv.indexOf('--' + name)
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null
}

/** La requête : les arguments qui ne sont ni une option ni sa valeur, joints par une espace. */
export function queryOf(argv) {
  const words = []
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) i += VALUED.includes(argv[i].slice(2)) ? 1 : 0
    else words.push(argv[i])
  }
  return words.join(' ').trim()
}

/** Où se trouve un passage : `artefact:début-fin`, ou `artefact#pointeur`. */
export const locate = (p) => (p.lines ? `${p.artifact_id}:${p.lines.join('-')}` : `${p.artifact_id}#${p.pointer ?? ''}`)

/** La liste lisible des résultats. */
export function formatResults(query, { results, unread, passages }) {
  const lines = [`Recherche « ${query} » : ${results.length} résultat(s) sur ${passages} passage(s)`]
  for (const r of results) {
    const fresh = r.freshness === 'confirmé' ? '' : `  ⚠ ${r.freshness}`
    lines.push(`${String(r.rank).padStart(3)}. ${r.score.toFixed(3).padStart(8)}  ${locate(r.passage)}${fresh}`)
    if (r.passage.section.length) lines.push(`             § ${r.passage.section.join(' › ')}`)
    lines.push('             ' + r.reasons.map((x) => `${x.criterion} ${x.weight}×${x.value}`).join(' + '))
    if (r.duplicates) lines.push(`             doublons : ${r.duplicates.join(', ')}`)
  }
  if (unread.length) lines.push(`  ⚠ ${unread.length} source(s) non relue(s) : ${unread.map((u) => u.artifact_id).join(', ')}`)
  return lines.join('\n')
}

/**
 * @param {string[]} argv arguments après `chercher`
 * @returns {number} code de sortie : 2 sans requête ni lot, 1 si un résultat ne passe pas le contrat ou si la fiche du
 *   lot est introuvable (AM-19 : avec `--lot`, la requête est dérivée de la fiche, la requête donnée ajoutée)
 */
export function runChercher(argv) {
  const given = queryOf(argv)
  const lot = option(argv, 'lot')
  if (!given && !lot) {
    console.error('usage : archimetrics chercher <requête> | --lot <id> [<requête>] [--root .] [--archi <dossier>] [--depot <dossier>]… [--lot <id>] [--max n] [--json]')
    return 2
  }
  const max = Number.parseInt(option(argv, 'max') ?? '10', 10)
  const run = search({ root: option(argv, 'root') ?? '.', archi: option(argv, 'archi'), depots: depotsOf(argv), lot, query: given, max: Number.isFinite(max) ? max : 10 })
  const invalid = run.results.flatMap((r) => validateSearchResult(r).errors)
  if (run.ficheMissing) console.error(`⚠ fiche ${lot} introuvable dans l'inventaire (--archi ?) : requête non dérivée`)
  if (argv.includes('--json')) console.log(JSON.stringify({ query: run.query, results: run.results, unread: run.unread, invalid, ...(lot ? { fiche: run.ficheMissing ? null : lot } : {}) }, null, 1))
  else console.log(formatResults(run.query, run))
  return invalid.length > 0 || run.ficheMissing ? 1 : 0
}
