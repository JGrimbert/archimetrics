// AM-18 : passages de code — en-tête, une déclaration par passage (nom en section), tranches au-delà de `maxLines`,
// repli par lignes, `.vue` / `.svelte` par blocs ; lignes exactes, contrat `archi.doc.passage/1`.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validatePassage } from '../../src/documents/contrats/index.mjs'
import { codePassages, declaredName } from '../../src/documents/passages/code.mjs'
import { passagesOf } from '../../src/documents/passages/index.mjs'
import { MODULE, PYTHON, SVELTE, VUE } from './arbres-code.mjs'

const shape = (parts) => parts.map((p) => [p.section, p.lines])
const cut = (text, path, maxLines = 40) => codePassages(text, { path, maxLines })

test('module JS : en-tête, puis une déclaration par passage, commentaire collé compris', () => {
  assert.deepEqual(shape(cut(MODULE, 'src/module.mjs')), [
    [[], [1, 2]], [['somme'], [4, 7]], [['LIMITE'], [9, 9]], [['Pile'], [11, 13]],
  ])
  const somme = cut(MODULE, 'src/module.mjs')[1]
  assert.equal(somme.text, MODULE.split('\n').slice(3, 7).join('\n'))
})

test('Python : def et class, décorateur rattaché à sa déclaration', () => {
  assert.deepEqual(shape(cut(PYTHON, 'src/lecteur.py')), [[[], [1, 2]], [['lire'], [4, 6]], [['Lecteur'], [8, 9]]])
})

test('noms déclarés : export default, async, TypeScript, réexport', () => {
  assert.equal(declaredName('export default function () {}'), 'default')
  assert.equal(declaredName('export default {'), 'default')
  assert.equal(declaredName('export async function lire() {'), 'lire')
  assert.equal(declaredName('export const x: number = 1'), 'x')
  assert.equal(declaredName('export interface Forme {'), 'Forme')
  assert.equal(declaredName("export { a, b } from './c.mjs'"), "export { a, b } from './c.mjs'")
  assert.equal(declaredName('async def f():', true), 'f')
})

test('déclaration longue tranchée en maxLines, même section ; lignes contiguës', () => {
  const text = ['export function longue() {', '  a()', '  b()', '  c()', '}', ''].join('\n')
  assert.deepEqual(shape(cut(text, 'x.js', 2)), [[['longue'], [1, 2]], [['longue'], [3, 4]], [['longue'], [5, 5]]])
})

test('fichier sans déclaration reconnue : repli par tranches de lignes', () => {
  assert.deepEqual(shape(cut('console.log(1)\nconsole.log(2)\n', 'a.js')), [[[], [1, 2]]])
  assert.deepEqual(shape(cut('a()\nb()\nc()\n', 'a.js', 2)), [[[], [1, 2]], [[], [3, 3]]])
  assert.deepEqual(shape(cut('  def indentee():\n    pass\n', 'a.py')), [[[], [1, 2]]])
})

test('.vue : bloc <template>, puis déclarations du bloc <script>, puis <style>', () => {
  assert.deepEqual(shape(cut(VUE, 'src/Carte.vue')), [
    [['<template>'], [1, 3]], [['<script>'], [5, 6]], [['titre'], [7, 7]], [['changer'], [8, 11]], [['<style>'], [13, 15]],
  ])
})

test('.svelte : balisage hors <script> en <template>, puis déclarations du <script>', () => {
  assert.deepEqual(shape(cut(SVELTE, 'src/Bouton.svelte')), [[['<template>'], [6, 7]], [['<script>'], [1, 2]], [['titre'], [3, 4]]])
})

test('passagesOf : un artefact de code se découpe par déclarations ; passages valides, lignes exactes, CRLF normalisé', () => {
  const artifact = { artifact_id: 'git:p:src/module.mjs', location: { path: 'src/module.mjs' } }
  const parts = passagesOf(artifact, MODULE.replace(/\n/g, '\r\n'))
  assert.deepEqual(shape(parts), shape(cut(MODULE, 'src/module.mjs')))
  const lines = MODULE.split('\n')
  for (const p of parts) {
    assert.deepEqual(validatePassage(p).errors, [])
    assert.equal(p.text, lines.slice(p.lines[0] - 1, p.lines[1]).join('\n'))
  }
  const md = passagesOf({ artifact_id: 'git:p:a.md', location: { path: 'a.md' } }, '# Titre\n\ntexte\n')
  assert.deepEqual(md.map((p) => p.section), [['Titre']])
})
