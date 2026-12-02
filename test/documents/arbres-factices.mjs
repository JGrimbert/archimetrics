// ARBRES FACTICES pour les tests de l'inventaire (AM-14) : un dépôt Git avec des `.md` et des relevés `.archimetrics/`,
// un référentiel archi (fiches, registre des décisions). Tout est créé dans le dossier temporaire du système.

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'

export function write(root, path, text) {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}

const run = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args], { cwd, stdio: 'ignore' })

/** Un dépôt Git factice : deux `.md` suivis (dont un en CRLF), un `.md` non suivi, un relevé et une page de relevé. */
export function makeRepo() {
  const root = mkdtempSync(join(tmpdir(), 'am14-depot-'))
  write(root, 'package.json', JSON.stringify({ name: 'factice' }))
  write(root, '.gitignore', '.archimetrics/\n')
  write(root, 'README.md', '# Factice\n\nUn dépôt de test.\n')
  write(root, 'docs/guide.md', '# Guide\r\n\r\nEn CRLF.\r\n')
  write(root, 'src/a.js', 'export const a = 1\n')
  run(root, 'init', '-q')
  run(root, 'add', '.')
  run(root, 'commit', '-q', '-m', 'init')
  write(root, 'brouillon.md', '# Non suivi\n')
  write(root, '.archimetrics/metrics.json', JSON.stringify({ schemaVersion: 'archimetrics.metrics/1', date: '2026-12-01T10:00:00.000Z', commit: 'abc1234' }))
  write(root, '.archimetrics/history.json', JSON.stringify([{ date: '2026-12-01T10:00:00.000Z', commit: 'abc1234' }]))
  write(root, '.archimetrics/README.md', '# archimetrics — métriques du code\n')
  write(root, '.archimetrics/svg/x.svg', '<svg/>')
  return root
}

const FICHE = (id, projet) => `---\nid: ${id}\nprojet: ${projet}\nchantier: Sujet ${id} — détail\nstatut: validé\n---\n## Objectif\nTexte.\n`

/** Un référentiel archi factice (non versionné) : deux fiches, une page de critères, un registre de deux décisions. */
export function makeArchi() {
  const root = mkdtempSync(join(tmpdir(), 'am14-archi-'))
  write(root, 'lots/AM-1.md', FICHE('AM-1', 'factice'))
  write(root, 'lots/AF-2.md', FICHE('AF-2', 'archiforge'))
  write(root, 'lots/F-1-criteres.md', '- [x] critère\n')
  write(root, 'ARCHI_DECISIONS.md', '# Registre\n\n## Index\n\n| D-001 | x |\n\n### D-001 — Première\n- texte un\n\n### D-002 — Seconde\n- texte deux\n')
  return root
}

/** Empreinte de chaque fichier d'un arbre (chemins relatifs en `/`), dossiers ignorés en option. */
export function snapshot(root, skip = []) {
  const out = {}
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, e.name)
      const rel = relative(root, abs).split('\\').join('/')
      if (skip.some((s) => rel === s || rel.startsWith(s + '/'))) continue
      if (e.isDirectory()) walk(abs)
      else out[rel] = createHash('sha256').update(readFileSync(abs)).digest('hex') + ':' + statSync(abs).mtimeMs
    }
  }
  walk(root)
  return out
}

export const cleanup = (...dirs) => dirs.forEach((d) => rmSync(d, { recursive: true, force: true }))
