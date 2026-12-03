// COMMANDE `archimetrics paquet [--requete <q>] [--lot <id>] [--inclure <id,…>] [--budget n] [--max n] [--objectif t]
// [--archi <dossier>] [--depot <dossier>]… [--root .] [--json | --texte]` (AM-16, AM-18) : résumé du paquet (inclus, exclus, dépassements, budget
// estimé), manifeste `archi.doc.context-pack/1` en JSON, ou texte assemblé. Avec `--lot` (AM-19), la requête est
// dérivée de la fiche (la requête donnée s'y ajoute) et les références de la fiche sont prises d'office.

import { validateContextPack } from '../contrats/index.mjs'
import { depotsOf } from '../inventaire/cli.mjs'
import { DEFAULT_BUDGET, DEFAULT_MAX, buildPack, parseIds, renderPack, summarizePack } from './index.mjs'

const USAGE = 'usage : archimetrics paquet [--requete <q>] [--lot <id>] [--inclure <id,…>] [--budget n] [--max n] [--objectif t] [--archi <dossier>] [--depot <dossier>]… [--root .] [--json | --texte]'

function option(argv, name) {
  const i = argv.indexOf('--' + name)
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null
}

/** Entier positif ou nul lu d'une option, ou le repli ; null si la valeur est invalide. */
function count(argv, name, fallback) {
  const raw = option(argv, name)
  if (raw === null) return fallback
  return /^\d+$/.test(raw) ? Number(raw) : null
}

/** Les options de la commande, ou `{ error }`. */
export function parsePaquetArgs(argv) {
  const query = option(argv, 'requete') ?? ''
  const explicit = parseIds(option(argv, 'inclure'))
  const budget = count(argv, 'budget', DEFAULT_BUDGET)
  const max = count(argv, 'max', DEFAULT_MAX)
  const lot = option(argv, 'lot')
  if (!query.trim() && explicit.length === 0 && !lot) return { error: 'requête, lot ou sélection explicite attendu' }
  if (budget === null || max === null) return { error: '--budget et --max attendent un entier positif ou nul' }
  return {
    root: option(argv, 'root') ?? '.', archi: option(argv, 'archi'), depots: depotsOf(argv), lot,
    objective: option(argv, 'objectif'), query, explicit, budget, max,
  }
}

/** Signalements sur la sortie d'erreur quand la sortie standard porte le JSON ou le texte. */
function reportErrors({ missing, invalid, referencesMissing, ficheMissing }) {
  if (ficheMissing) console.error(`⚠ fiche ${ficheMissing} introuvable dans l'inventaire (--archi ?) : requête non dérivée`)
  for (const m of missing) console.error(`⚠ sélection introuvable : ${m}`)
  for (const r of referencesMissing) console.error(`⚠ référence de la fiche introuvable : ${r}`)
  for (const e of invalid) console.error(`✗ ${e}`)
}

/**
 * @param {string[]} argv arguments après `paquet`
 * @returns {number} code de sortie : 2 sur un usage invalide, 1 si le manifeste échoue au contrat, si une sélection
 *   explicite ne désigne rien ou si la fiche du lot est introuvable, 0 sinon. Avec `--lot`, `--json` rend
 *   `{ requete, fiche, references_introuvables, pack }` (AM-19) : la requête effective hors du manifeste.
 */
export function runPaquet(argv) {
  const opts = parsePaquetArgs(argv)
  if (opts.error) {
    console.error(`${opts.error}\n${USAGE}`)
    return 2
  }
  const run = buildPack(opts)
  const invalid = validateContextPack(run.pack).errors
  const fiche = opts.lot && !run.ficheMissing ? opts.lot : null
  const notes = { missing: run.missing, unread: run.unread, invalid, query: run.query, referencesMissing: run.referencesMissing, ficheMissing: run.ficheMissing ? opts.lot : null }
  if (argv.includes('--json')) console.log(JSON.stringify(opts.lot ? { requete: run.query, fiche, references_introuvables: run.referencesMissing, pack: run.pack } : run.pack, null, 1))
  else if (argv.includes('--texte')) process.stdout.write(renderPack(run.pack, run.texts))
  else console.log(summarizePack(run.pack, notes))
  if (argv.includes('--json') || argv.includes('--texte')) reportErrors(notes)
  return invalid.length > 0 || run.missing.length > 0 || run.ficheMissing ? 1 : 0
}
