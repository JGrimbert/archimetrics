// LECTURE DES SOURCES (AM-15) : le texte d'un artefact de l'inventaire, relu depuis son producteur. Chemin relatif →
// fichier sous la racine du dépôt ; `archi://lots/<id>` → la fiche ; `archi://decisions/<D-xxx>` → la section du
// registre (les lignes d'un passage de décision sont relatives à cette section). Lecture seule, sans erreur levée.
// Dépôts liés (AM-18) : le chemin se lit sous le dossier du `project_id` de l'artefact (`roots`), sinon sous `root`.

import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DECISIONS_FILE, decisionSections, frontMatter } from '../inventaire/archi.mjs'
import { readSource } from '../inventaire/commun.mjs'

function readLot(archi, id) {
  const direct = readSource(join(archi, 'lots', `${id}.md`))
  if (!direct.error && frontMatter(direct.text)?.id === id) return direct
  let names = []
  try {
    names = readdirSync(join(archi, 'lots')).filter((n) => n.endsWith('.md')).sort()
  } catch { /* dossier absent : la fiche est introuvable */ }
  for (const name of names) {
    const src = readSource(join(archi, 'lots', name))
    if (!src.error && frontMatter(src.text)?.id === id) return src
  }
  return { error: 'absent', detail: `fiche ${id} introuvable` }
}

function readDecision(archi, id) {
  const src = readSource(join(archi, DECISIONS_FILE))
  if (src.error) return src
  const found = decisionSections(src.text).find((d) => d.id === id)
  return found ? { text: found.text } : { error: 'absent', detail: `décision ${id} introuvable` }
}

/**
 * Le texte d'un artefact.
 * @param {{ location: { path?: string, uri?: string } }} artifact
 * @param {{ root: string, archi?: string|null, roots?: Record<string, string>|null }} where racine du dépôt, du
 *   référentiel archi, et dossier de chaque `project_id` lu
 * @returns {{ text: string } | { error: string, detail: string }}
 */
export function readArtifactText(artifact, { root, archi = null, roots = null }) {
  const { path, uri } = artifact.location ?? {}
  if (path) return readSource(join(roots?.[artifact.project_id] ?? root, path))
  const m = /^archi:\/\/(lots|decisions)\/(.+)$/.exec(uri ?? '')
  if (!m || !archi) return { error: 'illisible', detail: `source non lisible ici : ${uri ?? '?'}` }
  return m[1] === 'lots' ? readLot(archi, m[2]) : readDecision(archi, m[2])
}
