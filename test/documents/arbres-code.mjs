// ARBRES FACTICES DE CODE (AM-18) : un dépôt Git avec des fichiers de code suivis (dont un trop gros, un minifié et un
// non suivi), un dépôt lié, un dossier lié hors Git. Tout est créé dans le dossier temporaire du système.

import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { write } from './arbres-factices.mjs'

const run = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args], { cwd, stdio: 'ignore' })

/** Crée un dépôt Git : `files` suivis, puis `untracked` écrits sans être ajoutés. */
export function gitRepo(prefix, files, untracked = {}) {
  const root = mkdtempSync(join(tmpdir(), prefix))
  for (const [path, text] of Object.entries(files)) write(root, path, text)
  run(root, 'init', '-q')
  run(root, 'add', '.')
  run(root, 'commit', '-q', '-m', 'init')
  for (const [path, text] of Object.entries(untracked)) write(root, path, text)
  return root
}

export const MODULE = [
  '// En-tête du module.',
  "import { x } from './x.mjs'",
  '',
  '/** Somme. */',
  'export function somme(a, b) {',
  '  return a + b',
  '}',
  '',
  'const LIMITE = 3',
  '',
  'class Pile {',
  '  push() {}',
  '}',
  '',
].join('\n')

export const PYTHON = ['"""Module."""', 'import os', '', '@decorateur', 'def lire(chemin):', '    return chemin', '', 'class Lecteur:', '    pass', ''].join('\n')

export const VUE = [
  '<template>',
  '  <p>{{ titre }}</p>',
  '</template>',
  '',
  '<script setup>',
  "import { ref } from 'vue'",
  "const titre = ref('x')",
  'function changer() {',
  "  titre.value = 'y'",
  '}',
  '</script>',
  '',
  '<style>',
  'p { color: red; }',
  '</style>',
  '',
].join('\n')

export const SVELTE = ['<script>', '  let n = 0', 'export let titre = "x"', '</script>', '', '<h1>{titre}</h1>', '<button>{n}</button>', ''].join('\n')

/** Le dépôt racine : un package `racine`, du Markdown, du code de chaque sorte, un gros fichier, un minifié. */
export function makeCodeRepo() {
  return gitRepo('am18-racine-', {
    'package.json': JSON.stringify({ name: 'racine' }),
    '.gitignore': '.archimetrics/\n',
    'README.md': '# Racine\n',
    'src/module.mjs': MODULE,
    'src/lecteur.py': PYTHON,
    'src/Carte.vue': VUE,
    'src/Bouton.svelte': SVELTE,
    'src/sans-declaration.js': 'console.log(1)\nconsole.log(2)\n',
    'test/module.test.mjs': "import { somme } from '../src/module.mjs'\n",
    'dist/gros.js': '// gros\n' + 'x = 1\n'.repeat(50_000),
    'dist/min.js': 'var a=' + '1+'.repeat(600) + '1\n',
    'src/style.css': 'p {}\n',
  }, { 'src/brouillon.js': 'export const brouillon = 1\n' })
}

/** Un dépôt lié : un package `lie`, un `.md`, un module. */
export const makeLinkedRepo = () => gitRepo('am18-lie-', {
  'package.json': JSON.stringify({ name: 'lie' }),
  'docs/lien.md': '# Lien\n\nDocument du dépôt lié, mot repère zanzibar.\n',
  'src/outil.ts': 'export function zanzibar(): number {\n  return 1\n}\n',
})
