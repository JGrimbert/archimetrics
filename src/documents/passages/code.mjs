// PASSAGES DE CODE (AM-18) : découpage lexical, sans analyseur syntaxique. Un passage d'en-tête (lignes avant la
// première déclaration : commentaire de tête, imports), puis un passage par déclaration de premier niveau (ligne en
// colonne 0 : `export`, `function`, `async function`, `class`, `const|let|var <nom> =` ; `def`, `async def`, `class`
// en Python), section = nom déclaré. Les commentaires et décorateurs collés au-dessus d'une déclaration lui
// appartiennent. Une déclaration longue est tranchée en `maxLines`. Sans déclaration reconnue : tranches de lignes.
// `.vue` et `.svelte` : le bloc `<template>`, puis les déclarations du bloc `<script>`, puis le bloc `<style>`.

const JS_DECL = /^(?:export\b|function\b|async\s+function\b|class\b|(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*[=:])/
const PY_DECL = /^(?:async\s+def|def|class)\s+[A-Za-z_]\w*/
const JS_NAME = /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?:function\s*\*?|class|const|let|var|interface|type|enum|namespace)\s*([A-Za-z_$][\w$]*)/
const PY_NAME = /^(?:async\s+)?(?:def|class)\s+([A-Za-z_]\w*)/
const ATTACHED = /^(?:\/\/|\/\*|\*|#|@)/

/** Le nom déclaré par une ligne de déclaration (`default`, ou la ligne abrégée, à défaut d'identifiant). */
export function declaredName(line, python = false) {
  const m = (python ? PY_NAME : JS_NAME).exec(line)
  if (m) return m[1]
  if (/^export\s+default\b/.test(line)) return 'default'
  return line.trim().replace(/\s+/g, ' ').slice(0, 60)
}

/** Index (0-based) des lignes de déclaration de `lines[from..to]`. */
function declarationStarts(lines, from, to, python) {
  const re = python ? PY_DECL : JS_DECL
  const out = []
  for (let i = from; i <= to; i += 1) if (re.test(lines[i])) out.push(i)
  return out
}

/** Remonte le début d'une déclaration sur les commentaires et décorateurs collés au-dessus (sans ligne vide). */
function attachedStart(lines, index, floor) {
  let start = index
  while (start - 1 >= floor && ATTACHED.test(lines[start - 1].trimStart()) && lines[start - 1].trim() !== '') start -= 1
  return start
}

/** Retire les lignes vides de début et de fin d'une plage ; `null` si elle est vide. */
function trimRange(lines, start, end) {
  let s = start
  let e = end
  while (s <= e && lines[s].trim() === '') s += 1
  while (e >= s && lines[e].trim() === '') e -= 1
  return s <= e ? [s, e] : null
}

/** Tranches de `size` lignes d'une plage, même section, lignes 1-indexées. */
export function slices(lines, start, end, section, size) {
  const range = trimRange(lines, start, end)
  if (!range) return []
  const out = []
  for (let from = range[0]; from <= range[1]; from += size) {
    const to = Math.min(range[1], from + size - 1)
    out.push({ section, lines: [from + 1, to + 1], pointer: null, text: lines.slice(from, to + 1).join('\n') })
  }
  return out
}

/**
 * Les passages d'une région de code `lines[from..to]` : en-tête, puis une déclaration par passage ; sans déclaration,
 * des tranches de section `fallback`.
 */
export function regionPassages(lines, from, to, { size, python = false, head = [], fallback = [] }) {
  const starts = declarationStarts(lines, from, to, python)
  if (starts.length === 0) return slices(lines, from, to, fallback, size)
  const bounds = starts.map((s, i) => attachedStart(lines, s, i === 0 ? from : starts[i - 1] + 1))
  const out = slices(lines, from, bounds[0] - 1, head, size)
  starts.forEach((s, i) => {
    const end = i + 1 < starts.length ? bounds[i + 1] - 1 : to
    out.push(...slices(lines, bounds[i], end, [declaredName(lines[s], python)], size))
  })
  return out
}

const BLOCK_OPEN = /^<(template|script|style)\b[^>]*>/
const blockClose = (tag) => new RegExp(`</${tag}\\s*>`)

/** Les blocs de premier niveau d'un composant : `{ tag, start, end }` (lignes de balise comprises, 0-based). */
export function componentBlocks(lines) {
  const out = []
  for (let i = 0; i < lines.length; i += 1) {
    const m = BLOCK_OPEN.exec(lines[i])
    if (!m) continue
    const close = blockClose(m[1])
    let end = i
    while (end < lines.length - 1 && !close.test(lines[end].slice(end === i ? m[0].length : 0))) end += 1
    out.push({ tag: m[1], start: i, end })
    i = end
  }
  return out
}

/** Lignes hors blocs `<script>`/`<style>` (balisage Svelte), en plages contiguës. */
function markupRanges(lines, blocks) {
  const out = []
  let from = 0
  for (const b of blocks.filter((x) => x.tag !== 'template')) {
    if (b.start > from) out.push({ tag: 'template', start: from, end: b.start - 1 })
    from = b.end + 1
  }
  if (from < lines.length) out.push({ tag: 'template', start: from, end: lines.length - 1 })
  return out
}

/** Passages d'un composant `.vue` ou `.svelte` ; sans bloc reconnu, `null` (repli par l'appelant). */
export function componentPassages(lines, { size, svelte = false }) {
  const blocks = componentBlocks(lines)
  if (blocks.length === 0) return null
  const templates = svelte && !blocks.some((b) => b.tag === 'template') ? markupRanges(lines, blocks) : blocks.filter((b) => b.tag === 'template')
  const out = templates.flatMap((b) => slices(lines, b.start, b.end, ['<template>'], size))
  for (const b of blocks.filter((x) => x.tag === 'script')) {
    out.push(...regionPassages(lines, b.start, b.end, { size, head: ['<script>'], fallback: ['<script>'] }))
  }
  for (const b of blocks.filter((x) => x.tag === 'style')) out.push(...slices(lines, b.start, b.end, ['<style>'], size))
  return out
}

/**
 * Les passages d'un fichier de code (fins de ligne déjà normalisées).
 * @param {string} text
 * @param {{ path: string, maxLines: number }} opts
 * @returns {{ section: string[], lines: [number, number], pointer: null, text: string }[]}
 */
export function codePassages(text, { path, maxLines }) {
  const lines = text.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const size = Math.max(1, Math.floor(maxLines))
  if (/\.(vue|svelte)$/.test(path)) {
    const parts = componentPassages(lines, { size, svelte: path.endsWith('.svelte') })
    if (parts) return parts
  }
  return regionPassages(lines, 0, lines.length - 1, { size, python: path.endsWith('.py') })
}
