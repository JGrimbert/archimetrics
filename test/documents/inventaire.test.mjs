// AM-14 : inventaire déterministe — trois producteurs sur des arbres factices, contrat, déterminisme, empreinte
// normalisée, CLI, écriture limitée au cache.

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validateArtifact } from '../../src/documents/contrats/index.mjs'
import { decisionSections, frontMatter } from '../../src/documents/inventaire/archi.mjs'
import { artifactId, contentHash, estimateTokens, repositoryName } from '../../src/documents/inventaire/commun.mjs'
import { CACHE_PATH, runInventory } from '../../src/documents/inventaire/index.mjs'
import { cleanup, makeArchi, makeRepo, snapshot } from './arbres-factices.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const repo = makeRepo()
const archi = makeArchi()
after(() => cleanup(repo, archi))

const ids = (run) => run.artifacts.map((a) => a.artifact_id)

test('même empreinte pour un contenu en CRLF, en CR et en LF ; jetons estimés sur le texte normalisé', () => {
  assert.equal(contentHash('a\r\nb\r\n'), contentHash('a\nb\n'))
  assert.equal(contentHash('a\rb\r'), contentHash('a\nb\n'))
  assert.notEqual(contentHash('a\nb\n'), contentHash('a\nb'))
  assert.match(contentHash('x'), /^sha256:[0-9a-f]{64}$/)
  assert.deepEqual(estimateTokens('abcd\r\n'), { value: 2, measure: 'estimé', method: 'caractères/4' })
})

test('identifiant dérivé producer:project:repère, nom de dépôt tiré du remote', () => {
  assert.equal(artifactId('git', 'p', { path: 'docs/a.md' }), 'git:p:docs/a.md')
  assert.equal(artifactId('archi', 'p', { uri: 'archi://lots/AM-1' }), 'archi:p:lots/AM-1')
  assert.equal(repositoryName('https://github.com/JGrimbert/archimetrics.git', '/x/y'), 'JGrimbert/archimetrics')
  assert.equal(repositoryName('git@github.com:o/r.git', '/x/y'), 'o/r')
  assert.equal(repositoryName(null, '/x/depot'), 'depot')
})

test('fiches : en-tête lu ; décisions : une section par D-xxx, jusqu’au titre suivant', () => {
  assert.equal(frontMatter('---\r\nid: AM-1\r\nprojet: p\r\n---\r\nx').id, 'AM-1')
  assert.equal(frontMatter('# pas d’en-tête'), null)
  const s = decisionSections('## Index\n| D-1 |\n### D-1 — Un\na\n### D-2 — Deux\nb\n## Fin\nc\n')
  assert.deepEqual(s.map((d) => [d.id, d.title, d.text]), [['D-1', 'Un', '### D-1 — Un\na\n'], ['D-2', 'Deux', '### D-2 — Deux\nb\n']])
})

test('trois producteurs couverts ; chaque artefact passe validateArtifact', () => {
  const run = runInventory({ root: repo, archi, write: false })
  assert.deepEqual(run.producers, ['git', 'archimetrics', 'archi'])
  assert.deepEqual(run.invalid, [])
  for (const a of run.artifacts) assert.deepEqual(validateArtifact(a).errors, [], a.artifact_id)
  assert.deepEqual(ids(run), [
    'archi:archi:decisions/D-001', 'archi:archi:decisions/D-002', 'archi:archiforge:lots/AF-2', 'archi:factice:lots/AM-1',
    'archimetrics:factice:.archimetrics/README.md', 'archimetrics:factice:.archimetrics/history.json', 'archimetrics:factice:.archimetrics/metrics.json',
    'git:factice:README.md', 'git:factice:docs/guide.md', 'git:factice:src/a.js',
  ])
  const by = Object.fromEntries(run.artifacts.map((a) => [a.artifact_id, a]))
  const metrics = by['archimetrics:factice:.archimetrics/metrics.json']
  assert.equal(metrics.artifact_type, 'archimetrics.metrics')
  assert.equal(metrics.generated_at, '2026-12-01T10:00:00.000Z')
  assert.deepEqual([metrics.origin.commit, metrics.origin.version], ['abc1234', 'archimetrics.metrics/1'])
  assert.equal(by['git:factice:docs/guide.md'].content_hash, contentHash('# Guide\n\nEn CRLF.\n'))
  assert.match(by['git:factice:README.md'].origin.commit, /^[0-9a-f]{40}$/)
  assert.equal(by['archi:factice:lots/AM-1'].title, 'AM-1 · Sujet AM-1')
  assert.deepEqual(by['archi:factice:lots/AM-1'].location, { uri: 'archi://lots/AM-1' })
  assert.equal(by['archi:archi:decisions/D-002'].artifact_type, 'archi.decision')
  assert.equal(run.artifacts.every((a) => a.freshness === 'confirmé' && a.stale === null), true)
})

test('deux passages sur des sources inchangées donnent une sortie identique', () => {
  const first = runInventory({ root: repo, archi })
  const second = runInventory({ root: repo, archi })
  assert.equal(JSON.stringify(second), JSON.stringify(first))
  const cache = readFileSync(join(repo, CACHE_PATH), 'utf8')
  runInventory({ root: repo, archi })
  assert.equal(readFileSync(join(repo, CACHE_PATH), 'utf8'), cache)
})

test('aucune écriture hors .archimetrics/documents/ (dépôt et référentiel archi)', () => {
  runInventory({ root: repo, archi })
  const before = { repo: snapshot(repo, ['.archimetrics/documents']), archi: snapshot(archi) }
  runInventory({ root: repo, archi })
  runInventory({ root: repo })
  assert.deepEqual({ repo: snapshot(repo, ['.archimetrics/documents']), archi: snapshot(archi) }, before)
  assert.deepEqual(readdirSync(join(repo, '.archimetrics', 'documents')), ['inventaire.json'])
})

test('seul index.mjs écrit, et seulement le cache ; ni réseau ni LLM dans src/documents/inventaire', () => {
  const dir = join(ROOT, 'src', 'documents', 'inventaire')
  for (const name of readdirSync(dir)) {
    const text = readFileSync(join(dir, name), 'utf8')
    const writes = /\b(writeFileSync|appendFileSync|mkdirSync|rmSync|unlinkSync|renameSync|copyFileSync|createWriteStream|writeFile|rm)\s*\(/g
    const found = [...text.matchAll(writes)].map((m) => m[1])
    if (name === 'index.mjs') assert.deepEqual(found.sort(), ['mkdirSync', 'writeFileSync'])
    else assert.deepEqual(found, [], name)
    assert.doesNotMatch(text, /from ['"](node:)?(https?|net|dgram|tls)['"]|\bfetch\s*\(|\/llm\//, name)
  }
})

test('CLI inventaire : résumé par producteur et liste JSON validée', () => {
  const bin = join(ROOT, 'bin', 'archimetrics.mjs')
  const text = spawnSync(process.execPath, [bin, 'inventaire', '--root', repo, '--archi', archi], { encoding: 'utf8' })
  assert.equal(text.status, 0, text.stderr)
  assert.match(text.stdout, /10 artefact\(s\), producteurs git, archimetrics, archi/)
  assert.match(text.stdout, /archi : 4 — confirmé 4 · à vérifier 0 · contradictoire 0/)
  const json = spawnSync(process.execPath, [bin, 'inventaire', '--root', repo, '--json'], { encoding: 'utf8' })
  assert.equal(json.status, 0, json.stderr)
  const doc = JSON.parse(json.stdout)
  assert.equal(doc.artifacts.length, 6)
  assert.deepEqual(doc.invalid, [])
  for (const a of doc.artifacts) assert.equal(validateArtifact(a).ok, true)
})
