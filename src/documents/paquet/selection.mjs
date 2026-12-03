// SÉLECTION EXPLICITE (AM-16) : les identifiants choisis par l'auteur → les passages qu'ils désignent. Un identifiant
// est un `artifact_id` (tous ses passages), `artifact_id:début-fin` (passages qui recoupent ces lignes) ou
// `artifact_id#pointeur` (passage JSON, pointeur exact). Un identifiant qui ne désigne rien est rendu dans `missing` :
// un choix de l'auteur n'est jamais ignoré en silence. Pur : aucune lecture de fichier.

/** Repère lisible d'un passage : `artefact:début-fin`, ou `artefact#pointeur`. */
export const locate = (p) => (p.lines ? `${p.artifact_id}:${p.lines.join('-')}` : `${p.artifact_id}#${p.pointer ?? ''}`)

/** Repère d'un passage tel que l'écrit le champ `duplicates` d'un résultat de recherche (AM-15). */
export const duplicateKey = (p) => p.artifact_id + (p.lines ? `:${p.lines.join('-')}` : (p.pointer ?? ''))

const overlaps = (lines, from, to) => lines !== null && lines[0] <= to && lines[1] >= from

/** Le filtre de passages d'un identifiant, ou null s'il ne vise aucun artefact connu. */
function matcherOf(id, known) {
  if (known.has(id)) return (p) => p.artifact_id === id
  const hash = id.lastIndexOf('#')
  if (hash > 0 && known.has(id.slice(0, hash))) {
    const [artifact, pointer] = [id.slice(0, hash), id.slice(hash + 1)]
    return (p) => p.artifact_id === artifact && p.pointer === pointer
  }
  const m = /^(.+):(\d+)(?:-(\d+))?$/.exec(id)
  if (m && known.has(m[1])) {
    const from = Number(m[2])
    const to = Number(m[3] ?? m[2])
    return (p) => p.artifact_id === m[1] && overlaps(p.lines, Math.min(from, to), Math.max(from, to))
  }
  return null
}

/**
 * Les entrées désignées par les identifiants, dans l'ordre des identifiants puis du document ; une entrée désignée
 * deux fois n'est prise qu'une fois.
 * @param {string[]} ids
 * @param {{ passage: object }[]} entries
 * @returns {{ selected: { entry: object, id: string }[], missing: string[] }}
 */
export function selectExplicit(ids, entries) {
  const known = new Set(entries.map((e) => e.passage.artifact_id))
  const selected = []
  const seen = new Set()
  const missing = []
  for (const id of ids) {
    const match = matcherOf(id, known)
    const hits = match ? entries.filter((e) => match(e.passage)) : []
    if (hits.length === 0) missing.push(id)
    for (const entry of hits) {
      if (seen.has(entry)) continue
      seen.add(entry)
      selected.push({ entry, id })
    }
  }
  return { selected, missing }
}

/** Les identifiants d'une liste `a,b , c` (vides retirés, ordre gardé, doublons ôtés). */
export const parseIds = (text) => [...new Set(String(text ?? '').split(',').map((s) => s.trim()).filter(Boolean))]
