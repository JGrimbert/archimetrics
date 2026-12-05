#!/usr/bin/env node
// archimetrics — métriques et garde-fous d'architecture.
//
//   archimetrics check     [--root .] [--config f]            garde-fous : code 1 sur une violation nouvelle (ou résorbée, mode strict)
//   archimetrics report    [--root .] [--out .archimetrics] [--history f]   écrit le rapport (pages, diagrammes, images, JSON)
//   archimetrics all       …                                   report + check (code de sortie du check)
//   archimetrics baseline  [--root .]                          écrit la baseline d'après l'état présent
//   archimetrics readme    [--root .] [--write README.md]      le bloc à poser dans le README du projet (ou l'y écrit, entre marqueurs)
//   archimetrics diff      <avant.json> <après.json> [--out d]  compare deux relevés → metrics-diff.json + .md (code 0)
//   archimetrics diff      --base <ref> [--head <ref>] [--root .] [--config f] [--out d]   idem entre une révision (git archive vers un
//                          dossier temporaire) et l'arbre de travail ou une autre révision ; le dépôt n'est pas touché
//   archimetrics review    [<commit>|<a>..<b>] [--root .] [--out d] [--no-llm] [--allow-remote] …   revue d'un changement →
//                          review.json (archimetrics.review/1) + review.md ; LLM local facultatif (src/review/cli.mjs)
//   archimetrics contexte  <fichier|symbole|fichier#nom>... [--profondeur n] [--budget jetons] [--json] [--root .]
//                          paquet de contexte d'une tâche : cibles en entier (coupées au budget), voisins en signatures, tests associés, jetons
//   archimetrics claude-md [<dossier>] [--ecrire] [--root r]   partie calculée du CLAUDE.md du dossier (imprimée ; posée
//                          entre balises avec --ecrire, texte manuel gardé) (src/contexte/cli.mjs)
//   archimetrics inventaire [--root .] [--archi <dossier>] [--depot <dossier>]… [--json]   inventaire des artefacts
//                          documentaires (archi.doc.artifact/1) : .md et code suivis, relevés, fiches et décisions d'archi,
//                          dépôts liés lus sans écriture ; fraîcheur (src/documents/inventaire)
//   archimetrics chercher  <requête> | --lot <id> [<requête>] [--root .] [--archi <dossier>] [--depot <dossier>]… [--lot <id>] [--max n] [--json]   passages de
//                          l'inventaire classés par score lexical explicable (archi.doc.search-result/1) ; --lot : requête dérivée de la fiche (src/documents/recherche)
//   archimetrics paquet    [--requete <q>] [--lot <id>] [--inclure <id,…>] [--budget n] [--archi <dossier>] [--depot <dossier>]… [--json | --texte]
//                          paquet de contexte budgété (archi.doc.context-pack/1) : sélection explicite gardée, exclusions
//                          motivées, dépassements ; --lot : requête et références de la fiche ; résumé, manifeste ou texte
//                          assemblé (src/documents/paquet)
//   archimetrics idees-synthese <dossier.json | -> [--json] [--model m] | --banc <dossier>   avis du LLM local (Ollama, jamais
//                          distant) sur un dossier d'idées voisines (archi.idee-dossier/1) : verdicts par paire, groupe, texte
//                          fusionné (archimetrics.idees-synthese/1) ; code 3 si indisponible ou invalide (src/idees/cli.mjs)
//   archimetrics usages-concernes <entree.json | -> [--json] [--model m] | --banc <dossier>   candidats (cas d'usage, idées,
//                          lots) concernés par une idée ou un cas selon le LLM local, chacun avec sa raison
//                          (archiforge.liens-locaux/1 → archimetrics.usages-concernes/1) ; code 3 si repli (src/usages/cli.mjs)
// Options : --no-git (sans points chauds) ; --summary <fichier> (compte rendu Markdown du check, ex. $GITHUB_STEP_SUMMARY).

import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
// Commandes documentaires chargées seules (moteur isolé, D-127) : elles ne tirent ni src/metrics ni ses analyseurs
// (typescript, @vue/compiler-sfc) ; les autres modules sont importés à la demande, après l'aiguillage.
import { runInventaire } from '../src/documents/inventaire/cli.mjs'
import { runChercher } from '../src/documents/recherche/cli.mjs'
import { runPaquet } from '../src/documents/paquet/cli.mjs'

const argv = process.argv.slice(2)
const cmd = argv[0] && !argv[0].startsWith('--') ? argv.shift() : 'all'
const opt = (name, fallback = null) => {
  const i = argv.indexOf('--' + name)
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : fallback
}
const flag = (name) => argv.includes('--' + name)

if (cmd === 'help' || flag('help')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'))
  process.exit(0)
}

if (cmd === 'inventaire') process.exit(runInventaire(argv))
if (cmd === 'chercher') process.exit(runChercher(argv))
if (cmd === 'paquet') process.exit(runPaquet(argv))
if (cmd === 'diff') process.exit((await import('../src/diff-cli.mjs')).runDiff(argv, opt))
if (cmd === 'review') process.exit(await (await import('../src/review/cli.mjs')).runReview(argv))
if (cmd === 'idees-synthese') process.exit(await (await import('../src/idees/cli.mjs')).runIdeesSynthese(argv))
if (cmd === 'usages-concernes') process.exit(await (await import('../src/usages/cli.mjs')).runUsagesConcernes(argv))
if (cmd === 'contexte')process.exit((await import('../src/contexte/cli.mjs')).runContexte(argv))
if (cmd === 'claude-md') process.exit((await import('../src/contexte/cli.mjs')).runClaudeMd(argv))

const { compare, readBaseline, writeBaseline } = await import('../src/baseline.mjs')
const { loadConfig } = await import('../src/config.mjs')
const { collect } = await import('../src/metrics/index.mjs')
const { checkMarkdown } = await import('../src/report/markdown.mjs')
const { writeReport } = await import('../src/report/index.mjs')
const { readmeBlock, updateReadme } = await import('../src/readme.mjs')

const root = resolve(opt('root', '.'))
const cfg = loadConfig(root, opt('config'))

if (cmd === 'readme') {
  const target = opt('write')
  if (target) {
    const p = resolve(root, target)
    writeFileSync(p, updateReadme(existsSync(p) ? readFileSync(p, 'utf8') : '', readmeBlock(cfg)))
    console.log(`Bloc archimetrics écrit dans ${p}`)
  } else console.log(readmeBlock(cfg))
  process.exit(0)
}

const t0 = Date.now()
const { result, model } = collect(cfg, { hotspots: !flag('no-git') })
for (const w of result.warnings) console.warn('⚠ ' + w)

if (cmd === 'baseline') {
  const p = writeBaseline(cfg, result.violations)
  console.log(`Baseline écrite : ${p} (${result.summary.violations} violation(s) tolérée(s)).`)
  process.exit(0)
}

const baseline = readBaseline(cfg)
const check = baseline.exists ? compare(cfg, result.violations, baseline) : null
result.baselinePath = cfg.baseline

if (cmd === 'report' || cmd === 'all') {
  const out = resolve(root, opt('out', '.archimetrics'))
  writeReport(cfg, result, model, check, { out, historyIn: opt('history') ? resolve(opt('history')) : null })
  console.log(`Rapport écrit dans ${out} (${((Date.now() - t0) / 1000).toFixed(1)} s).`)
}

const md = checkMarkdown(result, check)
const summary = opt('summary')
if (summary) appendFileSync(summary, md)
if (cmd === 'check' || cmd === 'all') {
  console.log(md)
  const s = result.summary
  console.log(`${s.files} fichiers · ${s.codeLines} lignes de code · ${s.functions} fonctions · duplication ${s.duplicationPercent} % · ${s.violations} violation(s) — ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  if (check && !check.ok) process.exit(1)
}
