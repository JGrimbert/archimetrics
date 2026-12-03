// RÉFÉRENCES DE LA FICHE (AM-19) : les références qu'une fiche cite (`ficheReferences`) → les passages qu'elles
// désignent. Lot ou décision : l'en-tête (premier passage) de sa fiche ou de sa section du registre ; `chemin:a-b` : les
// passages qui recoupent ces lignes ; chemin seul : l'en-tête du fichier. Un chemin se cherche dans tous les projets
// inventoriés (racine et dépôts liés). Une référence qui ne désigne rien est rendue dans `missing`. Pur.

const firstLine = (e) => e.passage.lines?.[0] ?? Number.POSITIVE_INFINITY
const overlaps = (lines, [from, to]) => Array.isArray(lines) && lines[0] <= to && lines[1] >= from

/** Le premier passage de chaque artefact retenu, par identifiant d'artefact. */
function headers(entries) {
  const best = new Map()
  for (const e of entries) {
    const prev = best.get(e.passage.artifact_id)
    if (!prev || firstLine(e) < firstLine(prev)) best.set(e.passage.artifact_id, e)
  }
  return [...best.values()].sort((a, b) => (a.passage.artifact_id < b.passage.artifact_id ? -1 : 1))
}

/** Les entrées désignées par une référence. */
function targetsOf(ref, entries) {
  if (ref.kind === 'lot' || ref.kind === 'décision') {
    const uri = `archi://${ref.kind === 'lot' ? 'lots' : 'decisions'}/${ref.ref}`
    return headers(entries.filter((e) => e.artifact.location?.uri === uri))
  }
  const same = entries.filter((e) => e.artifact.location?.path === ref.path)
  if (!ref.lines) return headers(same)
  return same.filter((e) => overlaps(e.passage.lines, ref.lines)).sort((a, b) => firstLine(a) - firstLine(b))
}

/**
 * Les entrées désignées par les références d'une fiche, dans l'ordre des références ; une entrée désignée deux fois
 * n'est prise qu'une fois.
 * @param {{ ref: string, kind: string, path?: string, lines?: number[]|null }[]} refs
 * @param {{ artifact: object, passage: object }[]} entries
 * @returns {{ selected: { entry: object, ref: string }[], missing: string[] }}
 */
export function selectReferences(refs, entries) {
  const selected = []
  const seen = new Set()
  const missing = []
  for (const ref of refs) {
    const hits = targetsOf(ref, entries)
    if (hits.length === 0) missing.push(ref.ref)
    for (const entry of hits) {
      if (seen.has(entry)) continue
      seen.add(entry)
      selected.push({ entry, ref: ref.ref })
    }
  }
  return { selected, missing }
}
