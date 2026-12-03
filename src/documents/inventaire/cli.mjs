// COMMANDE `archimetrics inventaire [--root .] [--archi <dossier>] [--depot <dossier>]… [--json]` (AM-14, AM-18) : résumé par producteur et par
// fraîcheur, ou la liste JSON des artefacts (chacun passé à `validateArtifact`) avec les signalements.

import { runInventory, summarize } from './index.mjs'

const FRESH = ['confirmé', 'à vérifier', 'contradictoire']

function option(argv, name) {
  const i = argv.indexOf('--' + name)
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null
}

/** Les valeurs d'une option répétable (`--depot a --depot b`), dans l'ordre donné. */
export function depotsOf(argv) {
  const out = []
  argv.forEach((a, i) => {
    if (a === '--depot' && argv[i + 1] && !argv[i + 1].startsWith('--')) out.push(argv[i + 1])
  })
  return out
}

/** Le résumé lisible d'un passage. */
export function formatSummary({ producers, artifacts, warnings, invalid }) {
  const table = summarize(artifacts)
  const lines = [`Inventaire documentaire : ${artifacts.length} artefact(s), producteurs ${producers.join(', ')}`]
  for (const p of producers) {
    const row = table[p] ?? { total: 0 }
    lines.push(`  ${p} : ${row.total} — ` + FRESH.map((f) => `${f} ${row[f] ?? 0}`).join(' · '))
  }
  for (const a of artifacts.filter((x) => x.freshness !== 'confirmé')) {
    lines.push(`  ⚠ ${a.freshness} : ${a.artifact_id}` + (a.stale?.observed === null ? ' (source absente ou illisible)' : ''))
  }
  for (const w of warnings) lines.push(`  ⚠ ${w.producer_id} ${w.where} : ${w.reason} (${w.detail})`)
  for (const v of invalid) lines.push(`  ✗ ${v.artifact_id} : ${v.errors.join(' ; ')}`)
  return lines.join('\n')
}

/**
 * @param {string[]} argv arguments après `inventaire`
 * @returns {number} code de sortie : 1 si un artefact ne passe pas le contrat
 */
export function runInventaire(argv) {
  const run = runInventory({ root: option(argv, 'root') ?? '.', archi: option(argv, 'archi'), depots: depotsOf(argv) })
  if (argv.includes('--json')) {
    console.log(JSON.stringify({ artifacts: run.artifacts, warnings: run.warnings, invalid: run.invalid }, null, 1))
  } else console.log(formatSummary(run))
  return run.invalid.length > 0 ? 1 : 0
}
