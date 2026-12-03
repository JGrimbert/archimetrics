// PASSAGES JSON (AM-15) : un relevé JSON se découpe par pointeur JSON (RFC 6901). Un membre de premier niveau forme un
// passage ; un membre trop gros (plus de `maxLines` × 80 caractères sérialisé) est descendu d'un niveau, jusqu'à une
// profondeur bornée. JSON invalide ou valeur scalaire : `null`, et l'appelant retombe sur le découpage par lignes.

const MAX_DEPTH = 3
const CHARS_PER_LINE = 80

/** Échappement RFC 6901 d'un segment de pointeur. */
export const escapeSegment = (key) => String(key).replace(/~/g, '~0').replace(/\//g, '~1')

const isContainer = (v) => v !== null && typeof v === 'object'
const entries = (v) => (Array.isArray(v) ? v.map((x, i) => [String(i), x]) : Object.entries(v))

function walk(value, keys, ctx, out) {
  for (const [key, child] of entries(value)) {
    const path = [...keys, key]
    const text = JSON.stringify(child)
    if (isContainer(child) && text.length > ctx.maxChars && path.length < MAX_DEPTH && entries(child).length > 0) {
      walk(child, path, ctx, out)
      continue
    }
    out.push({
      section: path.map((k) => (k === '' ? '(clé vide)' : k)),
      lines: null,
      pointer: '/' + path.map(escapeSegment).join('/'),
      text,
    })
  }
}

/**
 * Les passages d'un texte JSON, ou `null` s'il ne se découpe pas par pointeur.
 * @param {string} text
 * @param {{ maxLines: number }} opts
 * @returns {{ section: string[], lines: null, pointer: string, text: string }[] | null}
 */
export function jsonPassages(text, { maxLines }) {
  let doc
  try {
    doc = JSON.parse(text)
  } catch {
    return null
  }
  if (!isContainer(doc) || entries(doc).length === 0) return null
  const out = []
  walk(doc, [], { maxChars: Math.max(1, maxLines) * CHARS_PER_LINE }, out)
  return out
}
