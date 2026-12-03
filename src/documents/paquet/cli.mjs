// COMMANDE `archimetrics paquet --requete <q> [--lot <id>] [--inclure <id,…>] [--budget n] [--max n] [--objectif t]
// [--archi <dossier>] [--depot <dossier>]… [--root .] [--json | --texte]` (AM-16, AM-18) : résumé du paquet (inclus, exclus, dépassements, budget
// estimé), manifeste `archi.doc.context-pack/1` en JSON, ou texte assemblé.

import { validateContextPack } from '../contrats/index.mjs'
import { depotsOf } from '../inventaire/cli.mjs'
import { DEFAULT_BUDGET, DEFAULT_MAX, buildPack, parseIds, renderPack, summarizePack } from './index.mjs'

const USAGE = 'usage : archimetrics paquet --requete <q> [--lot <id>] [--inclure <id,…>] [--budget n] [--max n] [--objectif t] [--archi <dossier>] [--depot <dossier>]… [--root .] [--json | --texte]'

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
  if (!query.trim() && explicit.length === 0) return { error: 'requête ou sélection explicite attendue' }
  if (budget === null || max === null) return { error: '--budget et --max attendent un entier positif ou nul' }
  return {
    root: option(argv, 'root') ?? '.', archi: option(argv, 'archi'), depots: depotsOf(argv), lot: option(argv, 'lot'),
    objective: option(argv, 'objectif'), query, explicit, budget, max,
  }
}

/**
 * @param {string[]} argv arguments après `paquet`
 * @returns {number} code de sortie : 2 sur un usage invalide, 1 si le manifeste échoue au contrat ou si une sélection
 *   explicite ne désigne rien, 0 sinon
 */
export function runPaquet(argv) {
  const opts = parsePaquetArgs(argv)
  if (opts.error) {
    console.error(`${opts.error}\n${USAGE}`)
    return 2
  }
  const run = buildPack(opts)
  const invalid = validateContextPack(run.pack).errors
  if (argv.includes('--json')) console.log(JSON.stringify(run.pack, null, 1))
  else if (argv.includes('--texte')) process.stdout.write(renderPack(run.pack, run.texts))
  else console.log(summarizePack(run.pack, { missing: run.missing, unread: run.unread, invalid }))
  if (argv.includes('--json') || argv.includes('--texte')) {
    for (const m of run.missing) console.error(`⚠ sélection introuvable : ${m}`)
    for (const e of invalid) console.error(`✗ ${e}`)
  }
  return invalid.length > 0 || run.missing.length > 0 ? 1 : 0
}
