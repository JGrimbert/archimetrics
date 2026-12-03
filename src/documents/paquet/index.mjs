// PAQUET DE CONTEXTE SUR L'INVENTAIRE (AM-16) : inventaire d'AM-14 (sans écrire son cache), passages et fraîcheur
// d'AM-15, puis assemblage budgété. Le dépôt, les dépôts liés (AM-18) et le référentiel archi sont lus seulement.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { projectName } from '../inventaire/commun.mjs'
import { runInventory } from '../inventaire/index.mjs'
import { DEFAULT_MAX_LINES } from '../passages/index.mjs'
import { ficheReferences, missionQuery } from '../recherche/fiche.mjs'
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
 * @returns {{ pack: object, texts: string[], missing: string[], referencesMissing: string[], unread: object[],
 *   query: string, ficheMissing: boolean }} `query` : requête effective (AM-19 : dérivée de la fiche du lot, requête
 *   donnée ajoutée) ; les références de la fiche sont prises d'office
 */
export function buildPack({ root, archi = null, depots = [], query = '', lot = null, objective = null, explicit = [], budget, max, maxLines = DEFAULT_MAX_LINES, artifacts = null }) {
  const absRoot = resolve(root)
  const absArchi = archi ? resolve(archi) : null
  const inv = artifacts ? { artifacts, roots: null } : runInventory({ root: absRoot, archi: absArchi, depots, write: false })
  const where = { root: absRoot, archi: absArchi, roots: inv.roots }
  const { entries, unread } = collectPassages(inv.artifacts, { ...where, maxLines })
  const derived = missionQuery({ artifacts: inv.artifacts, lot, query, where })
  const mission = { project_id: projectName(absRoot), lot, objective }
  const references = derived.fiche ? ficheReferences(derived.fiche) : []
  const run = assemble({
    mission, query: derived.query, entries, explicit, budget, max, profile: lot ? 'lot' : null, engineVersion: ENGINE_VERSION,
    references, project: derived.fiche?.projet ?? null,
  })
  return { ...run, unread, query: derived.query, ficheMissing: derived.ficheMissing }
}
