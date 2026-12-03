// INDEX LEXICAL (AM-15) : termes par champ de chaque passage, fréquences documentaires et longueurs moyennes, pour un
// score BM25 écrit en JavaScript pur (sans MiniSearch ni fuse.js). Un terme rare (peu de passages le contiennent) pèse
// plus qu'un terme fréquent : c'est l'IDF.
//
// Repris de lolve-cartography (C:/lolve-cartography/lib/context/method-search.cjs) : la pondération par champ
// (`SEARCH_BOOST`, l. 24-36 → `FIELDS` ci-dessous) et l'invalidation de l'index par empreinte (`_fingerprint`,
// l. 55-61, `_buildIndex`, l. 117-124) ; l'empreinte porte ici sur les `content_hash` des passages (sha256), pas sur
// les seules clés : un passage modifié invalide aussi l'index. La pondération TF-IDF de MiniSearch est remplacée par BM25.

import { createHash } from 'node:crypto'
import { tokenize } from './termes.mjs'

/** Champs cherchés et leur poids : le titre de l'artefact, le chemin de titres, le chemin du fichier, le texte. */
export const FIELDS = Object.freeze({ titre: 3, section: 2, chemin: 1.5, corps: 1 })

const K1 = 1.2
const B = 0.75

/** Repère de l'artefact : chemin relatif ou URI. */
export const whereOf = (artifact) => artifact.location?.path ?? artifact.location?.uri ?? artifact.artifact_id

/** Le texte de chaque champ d'une entrée `{ artifact, passage }`. */
export function fieldTexts({ artifact, passage }) {
  return { titre: artifact.title ?? '', section: passage.section.join(' '), chemin: whereOf(artifact), corps: passage.text ?? '' }
}

function counts(terms) {
  const m = new Map()
  for (const t of terms) m.set(t, (m.get(t) ?? 0) + 1)
  return m
}

/** Empreinte d'un corpus : change si un passage est ajouté, retiré ou modifié. */
export function corpusFingerprint(entries) {
  const keys = entries.map(({ passage: p }) => `${p.artifact_id}\0${p.lines?.[0] ?? p.pointer}\0${p.content_hash}`).sort()
  return 'sha256:' + createHash('sha256').update(keys.join('\n')).digest('hex')
}

let memo = null

/**
 * Construit l'index d'un corpus, ou rend le précédent si l'empreinte n'a pas changé.
 * @param {{ artifact: object, passage: object }[]} entries
 */
export function buildIndex(entries) {
  const fingerprint = corpusFingerprint(entries)
  if (memo?.fingerprint === fingerprint && memo.entries === entries) return memo
  const docs = entries.map((e) => {
    const texts = fieldTexts(e)
    const fields = {}
    for (const f of Object.keys(FIELDS)) {
      const terms = tokenize(texts[f])
      fields[f] = { tf: counts(terms), length: terms.length }
    }
    return { entry: e, fields }
  })
  const df = new Map()
  for (const d of docs) {
    const seen = new Set(Object.values(d.fields).flatMap((f) => [...f.tf.keys()]))
    for (const t of seen) df.set(t, (df.get(t) ?? 0) + 1)
  }
  const avg = {}
  for (const f of Object.keys(FIELDS)) avg[f] = docs.reduce((s, d) => s + d.fields[f].length, 0) / (docs.length || 1)
  memo = { fingerprint, entries, docs, df, avg, size: docs.length }
  return memo
}

/** IDF de BM25 (toujours positive) : ln(1 + (N − df + 0,5) / (df + 0,5)). */
export function idf(index, term) {
  const n = index.df.get(term) ?? 0
  return Math.log(1 + (index.size - n + 0.5) / (n + 0.5))
}

/** Saturation BM25 d'une fréquence `tf` dans un champ de longueur `length` (moyenne `avg`). */
export function saturation(tf, length, avg) {
  if (tf === 0) return 0
  const norm = avg > 0 ? 1 - B + (B * length) / avg : 1
  return (tf * (K1 + 1)) / (tf + K1 * norm)
}

/** Valeur BM25 d'un champ d'un document pour des termes de requête (sans doublon). */
export function fieldValue(index, doc, field, terms) {
  const f = doc.fields[field]
  return terms.reduce((s, t) => s + idf(index, t) * saturation(f.tf.get(t) ?? 0, f.length, index.avg[field]), 0)
}
