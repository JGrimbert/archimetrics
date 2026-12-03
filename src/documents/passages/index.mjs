// DÉCOUPAGE EN PASSAGES (AM-15) : un artefact `archi.doc.artifact/1` et son texte → des passages `archi.doc.passage/1`.
// Markdown : par titres (chemin de titres, lignes 1-indexées), sections longues coupées en tranches bornées. JSON : par
// pointeur JSON. Code (AM-18) : en-tête puis une déclaration de premier niveau par passage. Chaque passage porte l'empreinte de l'artefact lu (`artifact_hash`) et la sienne (`content_hash`),
// calculées avec la normalisation CRLF→LF d'AM-14. Le texte est une donnée : il est découpé, jamais interprété.

import { PASSAGE_SCHEMA } from '../contrats/index.mjs'
import { contentHash, estimateTokens, normalize } from '../inventaire/commun.mjs'
import { isCodePath } from '../inventaire/git-code.mjs'
import { codePassages } from './code.mjs'
import { jsonPassages } from './json.mjs'
import { markdownPassages } from './markdown.mjs'

export const DEFAULT_MAX_LINES = 40

/**
 * Construit un passage conforme au contrat ; `text` (champ facultatif du contrat) garde l'extrait pour la recherche.
 * @param {{ artifactId: string, artifactHash: string, section: string[], lines: [number, number]|null,
 *   pointer: string|null, text: string }} p
 */
export function makePassage({ artifactId, artifactHash, section, lines, pointer, text }) {
  return {
    schema: PASSAGE_SCHEMA,
    artifact_id: artifactId,
    artifact_hash: artifactHash,
    section,
    lines,
    pointer,
    content_hash: contentHash(text),
    tokens: estimateTokens(text),
    text,
  }
}

/** Vrai si l'artefact se lit comme du JSON (chemin ou type de relevé). */
export function isJsonArtifact(artifact) {
  const where = artifact.location?.path ?? artifact.location?.uri ?? ''
  return where.endsWith('.json')
}

/**
 * Les passages d'un artefact, dans l'ordre du document.
 * @param {{ artifact_id: string, location: object }} artifact
 * @param {string} text contenu lu de la source
 * @param {{ maxLines?: number }} [opts] `maxLines` : longueur maximale d'un passage Markdown ou de code (en lignes)
 */
export function passagesOf(artifact, text, { maxLines = DEFAULT_MAX_LINES } = {}) {
  const clean = normalize(text)
  const base = { artifactId: artifact.artifact_id, artifactHash: contentHash(clean) }
  const path = artifact.location?.path ?? ''
  const parts = isJsonArtifact(artifact) ? jsonPassages(clean, { maxLines }) : isCodePath(path) ? codePassages(clean, { path, maxLines }) : null
  return (parts ?? markdownPassages(clean, { maxLines })).map((p) => makePassage({ ...base, ...p }))
}

/** Le passage sans son texte : la référence seule, telle que la publie un résultat de recherche. */
export function reference(passage) {
  const { text, ...ref } = passage
  return ref
}
