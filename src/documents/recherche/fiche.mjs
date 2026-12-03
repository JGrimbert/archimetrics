// LA FICHE DU LOT (AM-19) : avec `--lot <id>`, la fiche inventoriée (`archi://lots/<id>`) donne la requête (champ
// `chantier:`, premier paragraphe de `## Objectif`, chemins du `perimetre` sans jokers), le projet du lot (bonus du
// classement) et les références qu'elle cite (lots, décisions, chemins entre accents graves, avec ou sans lignes).
// Lecture seule ; l'analyse du texte est pure.

import { frontMatter } from '../inventaire/archi.mjs'
import { readArtifactText } from './sources.mjs'

/** L'URI d'inventaire de la fiche d'un lot. */
const ficheUri = (lot) => `archi://lots/${lot}`

/** Premier paragraphe non vide sous `## Objectif` (jusqu'à une ligne vide ou un titre). */
export function objectiveOf(text) {
  const lines = String(text).split(/\r?\n/)
  const start = lines.findIndex((l) => /^##\s+Objectif\s*$/i.test(l))
  if (start < 0) return ''
  const out = []
  for (const line of lines.slice(start + 1)) {
    if (/^#/.test(line)) break
    if (!line.trim()) {
      if (out.length) break
      continue
    }
    out.push(line.trim())
  }
  return out.join(' ')
}

/** Les chemins d'une liste d'en-tête `[a/**, b/*.md, c]`, jokers ôtés (`a`, `b`, `c`), sans doublon ni vide. */
export function perimeterPaths(value) {
  const items = String(value ?? '').replace(/^\[|\]$/g, '').split(',')
  const paths = items.map((s) => s.trim().replace(/\*\*?[^/]*$/, '').replace(/\/\*\*?\//g, '/').replace(/\/+$/, ''))
  return [...new Set(paths.filter((p) => p && !p.includes('*')))]
}

/**
 * Les éléments d'une fiche.
 * @param {string} text texte de la fiche
 * @returns {{ id: string|null, projet: string|null, chantier: string, objectif: string, perimetre: string[], text: string }}
 */
export function parseFiche(text) {
  const fm = frontMatter(text) ?? {}
  return { id: fm.id ?? null, projet: fm.projet || null, chantier: fm.chantier ?? '', objectif: objectiveOf(text), perimetre: perimeterPaths(fm.perimetre), text }
}

/** La requête dérivée d'une fiche, complétée de la requête donnée (ajoutée, jamais remplaçante). */
export function ficheQuery(fiche, extra = '') {
  return [fiche.chantier, fiche.objectif, fiche.perimetre.join(' '), extra].map((s) => String(s ?? '').trim()).filter(Boolean).join(' ')
}

const CITATION = /`([^`\s]+)`|(?<![\p{L}\p{N}/.-])([A-Z]{1,4}-\d+)(?![\p{L}\p{N}])/gu
const LOCATED = /^(.+?):(\d+)(?:-(\d+))?$/
const looksLikePath = (s) => !s.startsWith('-') && !s.includes('*') && !s.includes('<') && (s.includes('/') || /\.[a-z0-9]+$/i.test(s))

/** Une citation entre accents graves → `{ ref, kind: 'chemin', path, lines }`, ou null si ce n'est pas un chemin. */
function pathCitation(raw) {
  const m = LOCATED.exec(raw)
  const path = m ? m[1] : raw
  if (!looksLikePath(path)) return null
  const lines = m ? [Number(m[2]), Number(m[3] ?? m[2])].sort((a, b) => a - b) : null
  return { ref: raw, kind: 'chemin', path: path.replace(/^\.\//, ''), lines }
}

/** Un identifiant de lot ou de décision → `{ ref, kind }`, ou null. */
const idCitation = (raw) => (/^[A-Z]{1,4}-\d+$/.test(raw) ? { ref: raw, kind: /^D-\d+$/.test(raw) ? 'décision' : 'lot' } : null)

/**
 * Les références que cite une fiche, par ordre d'apparition, sans doublon ni la fiche elle-même : lots et décisions
 * (`XX-n`, `D-xxx`), chemins entre accents graves (`chemin`, `chemin:a-b`).
 * @param {{ id: string|null, text: string }} fiche
 * @returns {{ ref: string, kind: 'lot'|'décision'|'chemin', path?: string, lines?: number[]|null }[]}
 */
export function ficheReferences(fiche) {
  const out = []
  const seen = new Set([fiche.id])
  for (const m of String(fiche.text).matchAll(CITATION)) {
    const found = m[1] !== undefined ? pathCitation(m[1]) ?? idCitation(m[1]) : idCitation(m[2])
    if (!found || seen.has(found.ref)) continue
    seen.add(found.ref)
    out.push(found)
  }
  return out
}

/**
 * La fiche d'un lot dans l'inventaire, relue depuis archi, ou null si elle n'y est pas.
 * @param {object[]} artifacts artefacts de l'inventaire
 * @param {string} lot identifiant du lot
 * @param {{ root: string, archi?: string|null, roots?: Record<string, string>|null }} where
 */
function loadFiche(artifacts, lot, where) {
  const artifact = artifacts.find((a) => a.location?.uri === ficheUri(lot))
  if (!artifact) return null
  const src = readArtifactText(artifact, where)
  return src.error ? null : parseFiche(src.text)
}

/**
 * La requête effective d'une mission : sans `lot`, la requête donnée ; avec `lot`, celle dérivée de sa fiche, la requête
 * donnée ajoutée. `ficheMissing` signale un lot dont la fiche n'est pas dans l'inventaire (requête donnée seule).
 * @param {{ artifacts: object[], lot?: string|null, query?: string, where: object }} opts
 * @returns {{ query: string, fiche: object|null, ficheMissing: boolean }}
 */
export function missionQuery({ artifacts, lot = null, query = '', where }) {
  if (!lot) return { query: query.trim(), fiche: null, ficheMissing: false }
  const fiche = loadFiche(artifacts, lot, where)
  return fiche ? { query: ficheQuery(fiche, query), fiche, ficheMissing: false } : { query: query.trim(), fiche: null, ficheMissing: true }
}
