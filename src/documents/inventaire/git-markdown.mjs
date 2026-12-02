// PRODUCTEUR `git` (AM-14) : les fichiers `.md` suivis par Git d'un dépôt (`git ls-files`, lecture seule), un artefact
// `git.markdown` chacun. Un fichier suivi mais absent ou illisible de l'arbre de travail est signalé, pas inventé.

import { join } from 'node:path'
import { tryGit } from '../../git.mjs'
import { gitOrigin, makeArtifact, markdownTitle, readSource, warning } from './commun.mjs'

export const PRODUCER = 'git'

/**
 * Inventorie les `.md` suivis du dépôt `root`.
 * @param {{ root: string, project: string }} ctx
 * @returns {{ artifacts: object[], warnings: object[] }}
 */
export function inventoryGitMarkdown({ root, project }) {
  const listed = tryGit(['ls-files', '-z', '--', '*.md'], { cwd: root })
  if (listed == null) return { artifacts: [], warnings: [warning(PRODUCER, '.', 'illisible', 'pas un dépôt Git (git ls-files a échoué)')] }
  const origin = gitOrigin(root)
  const artifacts = []
  const warnings = []
  for (const path of listed.split('\0').filter(Boolean).sort()) {
    const src = readSource(join(root, path))
    if (src.error) {
      warnings.push(warning(PRODUCER, path, src.error, src.detail))
      continue
    }
    artifacts.push(makeArtifact({
      producer: PRODUCER, project, type: 'git.markdown', title: markdownTitle(src.text, path),
      location: { path }, origin: { ...origin, version: null }, text: src.text, bytes: src.bytes,
    }))
  }
  return { artifacts, warnings }
}
