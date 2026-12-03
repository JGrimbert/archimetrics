// PAQUET DE CONTEXTE SUR L'INVENTAIRE (AM-16) : inventaire d'AM-14 (sans écrire son cache), passages et fraîcheur
// d'AM-15, puis assemblage budgété. Le dépôt, les dépôts liés (AM-18) et le référentiel archi sont lus seulement.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { projectName } from '../inventaire/commun.mjs'
import { runInventory } from '../inventaire/index.mjs'
import { DEFAULT_MAX_LINES } from '../passages/index.mjs'
import { collectPassages } from '../recherche/index.mjs'
import { assemble } from './assemblage.mjs'

export { DEFAULT_BUDGET, DEFAULT_MAX, assemble } from './assemblage.mjs'
export { locate, parseIds, selectExplicit } from './selection.mjs'
export { renderPack, summarizePack } from './rendu.mjs'

const PACKAGE = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'))

/** Version du moteur inscrite dans chaque manifeste. */
export const ENGINE_VERSION = `archimetrics-documents ${PACKAGE.version}`

/**
 * Assemble le paquet d'une mission sur l'inventaire du dépôt `root` (et du référentiel `archi`, s'il est donné).
 * @param {{ root: string, archi?: string|null, depots?: string[], query?: string, lot?: string|null, objective?: string|null,
 *   explicit?: string[], budget?: number, max?: number, maxLines?: number, artifacts?: object[] }} opts
 *   `artifacts` remplace l'inventaire (tests, appelant qui l'a déjà)
 * @returns {{ pack: object, texts: string[], missing: string[], unread: object[] }}
 */
export function buildPack({ root, archi = null, depots = [], query = '', lot = null, objective = null, explicit = [], budget, max, maxLines = DEFAULT_MAX_LINES, artifacts = null }) {
  const absRoot = resolve(root)
  const absArchi = archi ? resolve(archi) : null
  const inv = artifacts ? { artifacts, roots: null } : runInventory({ root: absRoot, archi: absArchi, depots, write: false })
  const { entries, unread } = collectPassages(inv.artifacts, { root: absRoot, archi: absArchi, roots: inv.roots, maxLines })
  const mission = { project_id: projectName(absRoot), lot, objective }
  const run = assemble({ mission, query, entries, explicit, budget, max, profile: lot ? 'lot' : null, engineVersion: ENGINE_VERSION })
  return { ...run, unread }
}
