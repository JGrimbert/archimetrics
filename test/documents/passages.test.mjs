// AM-15 : découpage en passages — titres Markdown, lignes 1-indexées, sections longues bornées, pointeurs JSON,
// empreintes normalisées, contrat archi.doc.passage/1.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validatePassage } from '../../src/documents/contrats/index.mjs'
import { contentHash } from '../../src/documents/inventaire/commun.mjs'
import { passagesOf, reference } from '../../src/documents/passages/index.mjs'
import { escapeSegment } from '../../src/documents/passages/json.mjs'
import { artifactFor } from './corpus-factice.mjs'

const DOC = [
  '---', 'id: AM-1', '---', '', // 1-4 : préambule
  '# Titre', 'intro', '', // 5-7
  '## Partie A', 'texte A', '```', '# pas un titre', '```', '', // 8-13
  '### Sous-partie', 'détail', '', // 14-16
  '## Partie B', 'texte B', // 17-18
].join('\n') + '\n'

test('Markdown : chemin de titres, lignes 1-indexées, préambule, titres de blocs de code ignorés', () => {
  const ps = passagesOf(artifactFor('docs/a.md', DOC), DOC)
  assert.deepEqual(ps.map((p) => [p.section, p.lines]), [
    [[], [1, 3]],
    [['Titre'], [5, 6]],
    [['Titre', 'Partie A'], [8, 12]],
    [['Titre', 'Partie A', 'Sous-partie'], [14, 15]],
    [['Titre', 'Partie B'], [17, 18]],
  ])
  const lines = DOC.split('\n')
  for (const p of ps) assert.equal(p.text, lines.slice(p.lines[0] - 1, p.lines[1]).join('\n'))
})

test('chaque passage passe validatePassage et porte artifact_hash et content_hash ; la référence publiée est sans texte', () => {
  const art = artifactFor('docs/a.md', DOC)
  for (const p of passagesOf(art, DOC)) {
    assert.deepEqual(validatePassage(p).errors, [])
    assert.equal(p.artifact_hash, art.content_hash)
    assert.equal(p.content_hash, contentHash(p.text))
    assert.deepEqual(validatePassage(reference(p)).errors, [])
    assert.equal('text' in reference(p), false)
  }
})

test('même découpage et mêmes empreintes en CRLF et en LF', () => {
  const crlf = DOC.replace(/\n/g, '\r\n')
  const a = passagesOf(artifactFor('docs/a.md', DOC), DOC)
  const b = passagesOf(artifactFor('docs/a.md', crlf), crlf)
  assert.deepEqual(b, a)
})

test('document long : une section trop longue se coupe en passages bornés par le seuil', () => {
  const body = Array.from({ length: 95 }, (_, i) => `ligne ${i + 1}`)
  const text = ['# Long', ...body].join('\n') + '\n'
  const ps = passagesOf(artifactFor('long.md', text), text, { maxLines: 30 })
  assert.deepEqual(ps.map((p) => p.lines), [[1, 30], [31, 60], [61, 90], [91, 96]])
  assert.ok(ps.every((p) => p.lines[1] - p.lines[0] + 1 <= 30 && p.section[0] === 'Long'))
})

test('JSON : un passage par pointeur ; membre trop gros descendu ; segments échappés (RFC 6901)', () => {
  const doc = { schemaVersion: 'm/1', 'a/b~c': 1, files: Array.from({ length: 50 }, (_, i) => ({ rel: `src/f${i}.js`, lines: i })) }
  const text = JSON.stringify(doc, null, 1)
  const ps = passagesOf(artifactFor('.archimetrics/metrics.json', text), text, { maxLines: 10 })
  assert.equal(escapeSegment('a/b~c'), 'a~1b~0c')
  assert.deepEqual(ps.slice(0, 3).map((p) => p.pointer), ['/schemaVersion', '/a~1b~0c', '/files/0'])
  assert.equal(ps.length, 52)
  assert.ok(ps.every((p) => p.lines === null && validatePassage(p).ok))
  assert.deepEqual(ps[2].section, ['files', '0'])
})

test('JSON invalide : repli sur le découpage par lignes', () => {
  const text = '{ pas du json\n'
  const ps = passagesOf(artifactFor('x.json', text), text)
  assert.deepEqual(ps.map((p) => [p.lines, p.pointer]), [[[1, 1], null]])
})
