// BRIQUES COMMUNES DE L'INVENTAIRE (AM-14) : empreinte normalisée, estimation des jetons, lecture tolérante, identité
// et provenance d'un artefact `archi.doc.artifact/1`. Aucune écriture ; git n'est appelé qu'en lecture (src/git.mjs).

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { tryGit } from '../../git.mjs'
import { ARTIFACT_SCHEMA } from '../contrats/index.mjs'

export const TOKEN_METHOD = 'caractères/4'

/** Fins de ligne normalisées (CRLF et CR seuls → LF) : deux postes donnent la même empreinte. */
export const normalize = (text) => text.replace(/\r\n?/g, '\n')

/** Empreinte `sha256:<hex>` du texte après normalisation des fins de ligne. */
export const contentHash = (text) => 'sha256:' + createHash('sha256').update(normalize(text), 'utf8').digest('hex')

/** Jetons estimés (jamais présentés comme mesurés). */
export const estimateTokens = (text) => ({ value: Math.ceil(normalize(text).length / 4), measure: 'estimé', method: TOKEN_METHOD })

/**
 * Lit un fichier texte sans lever d'erreur.
 * @returns {{ text: string, bytes: number } | { error: 'absent' | 'illisible', detail: string }}
 */
export function readSource(file) {
  try {
    const buf = readFileSync(file)
    return { text: buf.toString('utf8'), bytes: buf.length }
  } catch (e) {
    return { error: e.code === 'ENOENT' ? 'absent' : 'illisible', detail: e.code ?? String(e.message) }
  }
}

/** Identifiant dérivé `<producer_id>:<project_id>:<repère>` ; le repère d'une URI est ce qui suit `schéma://`. */
export function artifactId(producer, project, location) {
  const mark = 'path' in location ? location.path : location.uri.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
  return `${producer}:${project}:${mark}`
}

/** `propriétaire/dépôt` d'une URL de remote, ou le nom du dossier faute de mieux. */
export function repositoryName(url, dir) {
  const m = url && /[:/]([^/:]+\/[^/]+?)(?:\.git)?\/?$/.exec(url.trim())
  return m ? m[1] : basename(dir)
}

/** Provenance Git d'un dossier : `{ repository, commit }`, `commit` à null hors dépôt. */
export function gitOrigin(dir) {
  const commit = tryGit(['rev-parse', 'HEAD'], { cwd: dir })?.trim() || null
  const url = commit ? tryGit(['remote', 'get-url', 'origin'], { cwd: dir }) : null
  return { repository: repositoryName(url, dir), commit }
}

/** Nom du projet : `name` du package.json s'il existe, sinon le nom du dossier. */
export function projectName(dir) {
  const pkg = readSource(`${dir}/package.json`)
  if (!pkg.error) {
    try {
      const name = JSON.parse(pkg.text).name
      if (typeof name === 'string' && name.trim()) return name.trim()
    } catch { /* package.json invalide : nom du dossier */ }
  }
  return basename(dir)
}

/** Premier titre Markdown `# …`, ou le repli donné. */
export function markdownTitle(text, fallback) {
  const m = /^#\s+(.+?)\s*#*\s*$/m.exec(text)
  return m ? m[1] : fallback
}

/**
 * Construit un artefact conforme au contrat à partir d'un contenu lu.
 * @param {{ producer: string, project: string, type: string, title: string, location: object,
 *   origin: { repository: string|null, commit: string|null, version?: string|null }, text: string, bytes: number,
 *   generatedAt?: string|null, derivedFrom?: object[] }} s
 */
export function makeArtifact(s) {
  const origin = { repository: s.origin.repository ?? null, commit: s.origin.commit ?? null, version: s.origin.version ?? null }
  if (origin.commit == null && origin.version == null) origin.version = 'arbre de travail non versionné'
  return {
    schema: ARTIFACT_SCHEMA,
    artifact_id: artifactId(s.producer, s.project, s.location),
    project_id: s.project,
    producer_id: s.producer,
    artifact_type: s.type,
    title: s.title,
    location: s.location,
    origin,
    derived_from: s.derivedFrom ?? [],
    content_hash: contentHash(s.text),
    size_bytes: s.bytes,
    tokens: estimateTokens(s.text),
    generated_at: s.generatedAt ?? null,
    freshness: 'confirmé',
  }
}

/** Signalement d'une source ou d'un fichier non lu. */
export const warning = (producer, where, reason, detail) => ({ producer_id: producer, where, reason, detail })
