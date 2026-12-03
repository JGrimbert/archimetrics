// LA COMMANDE `archimetrics idees-synthese` (AM-20, D-131 (b) étape 2) :
//   archimetrics idees-synthese <dossier.json | -> [--json] [--model <m>] [--delai <ms>] [--retries <n>]
//   archimetrics idees-synthese --banc <dossier de fixtures> [--json] [--model <m>] [--delai <ms>] [--retries <n>]
// Lit un dossier `archi.idee-dossier/1` (F-36 ; `-` : entrée standard) et rend l'avis du LLM local
// (`archimetrics.idees-synthese/1`). Toujours local : Ollama sur la boucle locale, `--allow-remote` refusé (code 2).
// Codes : 0 avis rendu (ou banc exécuté) ; 2 usage ou dossier illisible ; 3 repli (`indisponible` | `invalide`).

import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { createProvider } from '../llm/index.mjs'
import { banc, bancTexte } from './banc.mjs'
import { erreursDossier } from './schema.mjs'
import { synthetiser, syntheseTexte } from './synthese.mjs'

// Le modèle par défaut de D-007 (celui de `review`, recopié pour ne pas charger src/review).
export const DEFAULT_MODEL = 'qwen3:4b-instruct-2507-q4_K_M'

const OPTIONS = {
  json: { type: 'boolean', default: false },
  model: { type: 'string', default: DEFAULT_MODEL },
  banc: { type: 'string' },
  delai: { type: 'string', default: '180000' },
  retries: { type: 'string', default: '2' },
}

const USAGE = 'Usage : archimetrics idees-synthese <dossier.json | -> [--json] [--model <m>] | --banc <dossier>'

class UsageError extends Error {}

/** Le fournisseur de la sous-commande : Ollama local, sans autorisation distante possible. */
export function fournisseur(o, { fetch } = {}) {
  return createProvider({ type: 'ollama', model: o.model, timeoutMs: Number(o.delai) }, { allowRemote: false, fetch })
}

function lireOptions(argv) {
  if (argv.includes('--allow-remote')) throw new UsageError('--allow-remote refusé : idees-synthese reste local (AM-20, D-007)')
  try {
    return parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true })
  } catch (e) {
    throw new UsageError(`${e.message}\n${USAGE}`)
  }
}

function lireDossier(source, lireEntree) {
  let dossier
  try {
    dossier = JSON.parse(source === '-' ? lireEntree() : readFileSync(source, 'utf8'))
  } catch (e) {
    throw new UsageError(`dossier illisible (${source}) : ${e.message}`)
  }
  const erreurs = erreursDossier(dossier)
  if (erreurs.length) throw new UsageError(erreurs.join(' ; '))
  return dossier
}

/**
 * Exécute `archimetrics idees-synthese` ; rend le code de sortie.
 * @param {string[]} argv arguments après `idees-synthese`
 * @param {{ fetch?: typeof fetch, print?: (s: string) => void, lireEntree?: () => string }} [deps]
 */
export async function runIdeesSynthese(argv, deps = {}) {
  const { print = (s) => process.stdout.write(`${s}\n`), lireEntree = () => readFileSync(0, 'utf8') } = deps
  try {
    const { values: o, positionals } = lireOptions(argv)
    if (o.banc ? positionals.length : positionals.length !== 1) throw new UsageError(USAGE)
    const provider = fournisseur(o, deps)
    const retries = Number(o.retries)
    const { code, sortie } = o.banc
      ? await banc(o.banc, provider, { retries })
      : await synthetiser(lireDossier(positionals[0], lireEntree), provider, { retries })
    const texte = o.banc ? bancTexte : syntheseTexte
    print(o.json ? JSON.stringify(sortie, null, 1) : texte(sortie))
    return code
  } catch (e) {
    process.stderr.write(`✖ ${e.message}\n`)
    return e instanceof UsageError ? 2 : 1
  }
}
