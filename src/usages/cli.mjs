// LA COMMANDE `archimetrics usages-concernes` (AM-22, D-156 (a)) :
//   archimetrics usages-concernes <entree.json | -> [--json] [--model <m>] [--delai <ms>] [--retries <n>]
//   archimetrics usages-concernes --banc <dossier de fixtures> [--json] [--model <m>] [--delai <ms>] [--retries <n>]
// Lit une entrée `archiforge.liens-locaux/1` (`-` : entrée standard) et rend les candidats concernés selon le LLM local
// (`archimetrics.usages-concernes/1`). Toujours local : Ollama sur la boucle locale, `--allow-remote` refusé (code 2).
// Codes : 0 avis rendu (liste vide comprise, ou banc exécuté) ; 2 usage ou entrée illisible ; 3 repli.

import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { createProvider } from '../llm/index.mjs'
import { banc, bancTexte } from './banc.mjs'
import { concernes, concernesTexte } from './concernes.mjs'
import { CONTEXTE_MIN, contexteNecessaire } from './prompt.mjs'
import { erreursEntree } from './schema.mjs'

// Le modèle par défaut de D-007 (celui de `review` et d'`idees-synthese`).
export const DEFAULT_MODEL = 'qwen3:4b-instruct-2507-q4_K_M'

// Sortie bornée : sans borne, le modèle a tourné plus de 300 s sur une fixture à 4 candidats (banc du 2026-12-05).
export const REPONSE_MAX_JETONS = 1536

const OPTIONS = {
  json: { type: 'boolean', default: false },
  model: { type: 'string', default: DEFAULT_MODEL },
  banc: { type: 'string' },
  delai: { type: 'string', default: '180000' },
  retries: { type: 'string', default: '2' },
}

const USAGE = 'Usage : archimetrics usages-concernes <entree.json | -> [--json] [--model <m>] [--delai <ms>] [--retries <n>] | --banc <dossier>'

class UsageError extends Error {}

/** Le fournisseur de la sous-commande : Ollama local, sans autorisation distante possible. */
export function fournisseur(o, { fetch } = {}, numCtx = CONTEXTE_MIN) {
  const spec = { type: 'ollama', model: o.model, timeoutMs: Number(o.delai), options: { num_ctx: numCtx, num_predict: REPONSE_MAX_JETONS } }
  return createProvider(spec, { allowRemote: false, fetch })
}

/** La fabrique de fournisseurs : un par entrée, fenêtre de contexte réglée sur la taille du prompt. */
const fabrique = (o, deps) => Object.assign((entree) => fournisseur(o, deps, contexteNecessaire(entree)), { model: o.model })

function lireOptions(argv) {
  if (argv.includes('--allow-remote')) throw new UsageError('--allow-remote refusé : usages-concernes reste local (AM-22, D-007)')
  try {
    return parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true })
  } catch (e) {
    throw new UsageError(`${e.message}\n${USAGE}`)
  }
}

function lireEntreeJson(source, lireEntree) {
  let entree
  try {
    entree = JSON.parse(source === '-' ? lireEntree() : readFileSync(source, 'utf8'))
  } catch (e) {
    throw new UsageError(`entrée illisible (${source}) : ${e.message}`)
  }
  const erreurs = erreursEntree(entree)
  if (erreurs.length) throw new UsageError(`entrée refusée : ${erreurs.slice(0, 10).join(' ; ')}`)
  return entree
}

/**
 * Exécute `archimetrics usages-concernes` ; rend le code de sortie.
 * @param {string[]} argv arguments après `usages-concernes`
 * @param {{ fetch?: typeof fetch, print?: (s: string) => void, lireEntree?: () => string, erreur?: (s: string) => void }} [deps]
 */
export async function runUsagesConcernes(argv, deps = {}) {
  const {
    print = (s) => process.stdout.write(`${s}\n`),
    erreur = (s) => process.stderr.write(`${s}\n`),
    lireEntree = () => readFileSync(0, 'utf8'),
  } = deps
  try {
    const { values: o, positionals } = lireOptions(argv)
    if (o.banc ? positionals.length : positionals.length !== 1) throw new UsageError(USAGE)
    const entree = o.banc ? null : lireEntreeJson(positionals[0], lireEntree)
    fournisseur(o, deps) // garde locale vérifiée avant toute lecture du banc
    const fournir = fabrique(o, deps)
    const retries = Number(o.retries)
    const { code, sortie } = o.banc ? await banc(o.banc, fournir, { retries }) : await concernes(entree, fournir, { retries })
    const texte = o.banc ? bancTexte : concernesTexte
    print(o.json ? JSON.stringify(sortie, null, 1) : texte(sortie))
    return code
  } catch (e) {
    erreur(`✖ ${e.message}`)
    return e instanceof UsageError ? 2 : 1
  }
}
