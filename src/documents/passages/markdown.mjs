// PASSAGES MARKDOWN (AM-15) : une section par titre ATX (`#` à `######`, hors blocs de code clôturés), avec le chemin
// des titres englobants ; le texte avant le premier titre (en-tête de fiche, préambule) forme une section `[]`. Une
// section plus longue que `maxLines` est coupée en tranches consécutives de même chemin de titres.

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/
const FENCE = /^\s*(```|~~~)/

/** Les titres du document : `{ index, level, title }` (index 0-based), blocs de code clôturés exclus. */
export function headings(lines) {
  const out = []
  let fence = null
  lines.forEach((line, index) => {
    const f = FENCE.exec(line)
    if (f) fence = fence === null ? f[1] : fence === f[1] ? null : fence
    if (fence !== null || f) return
    const h = HEADING.exec(line)
    if (h) out.push({ index, level: h[1].length, title: h[2] })
  })
  return out
}

/** Les sections `{ section, start, end }` (lignes 0-based, fin incluse), préambule compris s'il n'est pas vide. */
export function sections(lines) {
  const heads = headings(lines)
  const out = []
  const firstHead = heads.length ? heads[0].index : lines.length
  if (lines.slice(0, firstHead).some((l) => l.trim() !== '')) out.push({ section: [], start: 0, end: firstHead - 1 })
  const stack = []
  heads.forEach((h, i) => {
    while (stack.length && stack.at(-1).level >= h.level) stack.pop()
    stack.push(h)
    const end = (i + 1 < heads.length ? heads[i + 1].index : lines.length) - 1
    out.push({ section: stack.map((s) => s.title), start: h.index, end })
  })
  return out
}

/** Retire les lignes vides de fin d'une plage (la plage garde au moins sa première ligne). */
function trimEnd(lines, start, end) {
  let e = end
  while (e > start && lines[e].trim() === '') e -= 1
  return e
}

/**
 * Les passages d'un texte Markdown (fins de ligne déjà normalisées).
 * @param {string} text
 * @param {{ maxLines: number }} opts
 * @returns {{ section: string[], lines: [number, number], pointer: null, text: string }[]}
 */
export function markdownPassages(text, { maxLines }) {
  const lines = text.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const size = Math.max(1, Math.floor(maxLines))
  const out = []
  for (const s of sections(lines)) {
    const end = trimEnd(lines, s.start, s.end)
    for (let from = s.start; from <= end; from += size) {
      const to = Math.min(end, from + size - 1)
      const chunk = lines.slice(from, to + 1).join('\n')
      if (chunk.trim() === '') continue
      out.push({ section: s.section, lines: [from + 1, to + 1], pointer: null, text: chunk })
    }
  }
  return out
}
