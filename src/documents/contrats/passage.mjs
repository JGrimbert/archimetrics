// CONTRAT `archi.doc.passage/1` (AM-13) : un extrait d'artefact, référencé jusqu'à la section et aux lignes. Le passage
// porte l'empreinte de l'artefact au moment de l'extraction (`artifact_hash`) : un changement de source le rend périmé.
// Le texte n'est pas dans le contrat (référence seulement) ; un champ `text` facultatif reste possible.

import { checkTokens, checker, result } from './base.mjs'

export const PASSAGE_SCHEMA = 'archi.doc.passage/1'

/**
 * @typedef {{
 *   schema: string, artifact_id: string, artifact_hash: string, section: string[],
 *   lines: [number, number] | null, pointer: string | null, content_hash: string,
 *   tokens: { value: number, measure: 'estimé'|'réel', method: string }
 * }} Passage
 */

function checkLines(v, path, errors) {
  const c = checker(errors)
  if (v === null) return
  const ok = Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n) && n >= 1) && v[0] <= v[1]
  if (!ok) c.fail(path, '[début, fin] attendu (entiers ≥ 1, début ≤ fin) ou null')
}

function checkSection(v, path, errors) {
  const c = checker(errors)
  if (!c.array(v, path)) return
  v.forEach((t, i) => c.text(t, `${path}[${i}]`))
}

/**
 * Valide un passage. `section` vide : tout le document. `pointer` : pointeur JSON (RFC 6901) pour un artefact JSON.
 * @param {unknown} p
 * @param {string} [path]
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validatePassage(p, path = 'passage') {
  const errors = []
  const c = checker(errors)
  if (!c.object(p, path)) return result(errors)
  c.schema(p.schema, PASSAGE_SCHEMA, `${path}.schema`)
  c.text(p.artifact_id, `${path}.artifact_id`)
  c.hash(p.artifact_hash, `${path}.artifact_hash`)
  checkSection(p.section, `${path}.section`, errors)
  checkLines(p.lines, `${path}.lines`, errors)
  if (p.pointer !== null && !(typeof p.pointer === 'string' && p.pointer.startsWith('/'))) {
    c.fail(`${path}.pointer`, 'pointeur JSON « /… » ou null attendu')
  }
  c.hash(p.content_hash, `${path}.content_hash`)
  checkTokens(p.tokens, `${path}.tokens`, errors)
  return result(errors)
}
