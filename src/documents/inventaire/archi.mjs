// PRODUCTEUR `archi` (AM-14) : les fiches de lot (`lots/*.md` à en-tête `id:`) et les décisions (sections `### D-xxx`
// de `ARCHI_DECISIONS.md`) d'un référentiel archi passé en argument. Lecture seule : rien n'est écrit dans archi.

import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { gitOrigin, makeArtifact, readSource, warning } from './commun.mjs'

export const PRODUCER = 'archi'
export const DECISIONS_FILE = 'ARCHI_DECISIONS.md'

/** Champs simples `clé: valeur` de l'en-tête `---` d'une fiche, ou null sans en-tête. */
export function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!m) return null
  const fields = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([a-z_]+):\s*(.*)$/.exec(line)
    if (kv) fields[kv[1]] = kv[2].trim()
  }
  return fields
}

/** Les sections `### D-xxx — titre` du registre, chacune jusqu'au titre suivant de niveau 2 ou 3. */
export function decisionSections(text) {
  const lines = text.split(/\r?\n/)
  const out = []
  let cur = null
  for (const line of lines) {
    const head = /^###\s+(D-\d+)\s+[—-]\s+(.+?)\s*$/.exec(line)
    if (head || /^#{2,3}\s/.test(line)) {
      if (cur) out.push(cur)
      cur = head ? { id: head[1], title: head[2], lines: [line] } : null
    } else if (cur) cur.lines.push(line)
  }
  if (cur) out.push(cur)
  return out.map((s) => ({ id: s.id, title: s.title, text: s.lines.join('\n').trimEnd() + '\n' }))
}

function inventoryLots(root, origin) {
  let names
  try {
    names = readdirSync(join(root, 'lots')).filter((n) => n.endsWith('.md')).sort()
  } catch (e) {
    return { artifacts: [], warnings: [warning(PRODUCER, 'lots', e.code === 'ENOENT' ? 'absent' : 'illisible', e.code ?? e.message)] }
  }
  const artifacts = []
  const warnings = []
  for (const name of names) {
    const src = readSource(join(root, 'lots', name))
    if (src.error) {
      warnings.push(warning(PRODUCER, `lots/${name}`, src.error, src.detail))
      continue
    }
    const fm = frontMatter(src.text)
    if (!fm?.id) continue
    const subject = (fm.chantier ?? '').split(' — ')[0].trim()
    artifacts.push(makeArtifact({
      producer: PRODUCER, project: fm.projet || 'archi', type: 'archi.fiche-lot', title: subject ? `${fm.id} · ${subject}` : fm.id,
      location: { uri: `archi://lots/${fm.id}` }, origin, text: src.text, bytes: src.bytes,
    }))
  }
  return { artifacts, warnings }
}

function inventoryDecisions(root, origin) {
  const src = readSource(join(root, DECISIONS_FILE))
  if (src.error) return { artifacts: [], warnings: [warning(PRODUCER, DECISIONS_FILE, src.error, src.detail)] }
  const artifacts = decisionSections(src.text).map((d) => makeArtifact({
    producer: PRODUCER, project: 'archi', type: 'archi.decision', title: `${d.id} · ${d.title}`,
    location: { uri: `archi://decisions/${d.id}` }, origin, text: d.text, bytes: Buffer.byteLength(d.text, 'utf8'),
  }))
  return { artifacts, warnings: [] }
}

/**
 * Inventorie fiches et décisions du référentiel archi `archiRoot`.
 * @param {{ archiRoot: string }} ctx
 * @returns {{ artifacts: object[], warnings: object[] }}
 */
export function inventoryArchi({ archiRoot }) {
  const g = gitOrigin(archiRoot)
  const origin = { repository: g.repository, commit: g.commit, version: null }
  const lots = inventoryLots(archiRoot, origin)
  const decisions = inventoryDecisions(archiRoot, origin)
  return { artifacts: [...lots.artifacts, ...decisions.artifacts], warnings: [...lots.warnings, ...decisions.warnings] }
}
