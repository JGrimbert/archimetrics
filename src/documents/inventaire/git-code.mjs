// PRODUCTEUR `git`, FICHIERS DE CODE (AM-18) : les fichiers de code suivis par Git (`git ls-files`, lecture seule),
// tests compris, un artefact `git.code` chacun (même producteur que les `.md`, type préfixé : aucun changement de
// contrat). Un fichier trop gros ou minifié (ligne trop longue) est écarté et signalé, jamais caché.

import { statSync } from 'node:fs'
import { join } from 'node:path'
import { tryGit } from '../../git.mjs'
import { gitOrigin, makeArtifact, readSource, warning } from './commun.mjs'

export const PRODUCER = 'git'
export const CODE_EXTENSIONS = ['.js', '.mjs', '.cjs', '.ts', '.vue', '.svelte', '.py']
export const MAX_BYTES = 256 * 1024
export const MAX_LINE_CHARS = 1000

/** Vrai si le chemin porte une extension de code inventoriée. */
export const isCodePath = (path) => CODE_EXTENSIONS.some((ext) => path.endsWith(ext))

/** Première ligne de plus de `MAX_LINE_CHARS` caractères (1-indexée), ou 0. */
function longLine(text) {
  const lines = text.split(/\r\n?|\n/)
  const i = lines.findIndex((l) => l.length > MAX_LINE_CHARS)
  return i + 1
}

/** Lit un fichier de code, ou rend la raison de l'écarter : `{ src }` ou `{ skip: [raison, détail] }`. */
function readCode(file) {
  let size
  try {
    size = statSync(file).size
  } catch (e) {
    return { skip: [e.code === 'ENOENT' ? 'absent' : 'illisible', e.code ?? String(e.message)] }
  }
  if (size > MAX_BYTES) return { skip: ['écarté', `fichier de ${size} octets, plus de 256 Ko`] }
  const src = readSource(file)
  if (src.error) return { skip: [src.error, src.detail] }
  const line = longLine(src.text)
  if (line) return { skip: ['écarté', `ligne ${line} de plus de 1 000 caractères (fichier minifié ou généré)`] }
  return { src }
}

/**
 * Inventorie les fichiers de code suivis du dépôt `root`.
 * @param {{ root: string, project: string }} ctx
 * @returns {{ artifacts: object[], warnings: object[] }}
 */
export function inventoryGitCode({ root, project }) {
  const listed = tryGit(['ls-files', '-z', '--', ...CODE_EXTENSIONS.map((e) => `*${e}`)], { cwd: root })
  if (listed == null) return { artifacts: [], warnings: [] }
  const origin = gitOrigin(root)
  const artifacts = []
  const warnings = []
  for (const path of listed.split('\0').filter(isCodePath).sort()) {
    const { src, skip } = readCode(join(root, path))
    if (skip) {
      warnings.push(warning(PRODUCER, path, ...skip))
      continue
    }
    artifacts.push(makeArtifact({
      producer: PRODUCER, project, type: 'git.code', title: path,
      location: { path }, origin: { ...origin, version: null }, text: src.text, bytes: src.bytes,
    }))
  }
  return { artifacts, warnings }
}
