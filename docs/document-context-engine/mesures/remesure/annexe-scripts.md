# Annexe : scripts de la remesure (AM-21)

Scripts lancés depuis `%TEMP%/am21` (hors du dépôt), recopiés ici tels qu'exécutés. Aucun LLM, aucun réseau ; ils
clonent localement (`git clone --no-checkout` puis `checkout`), lancent `archimetrics paquet`, `contexte` et `chercher`, et
`perimetreDeLIdee` d'une copie d'ArchiForge ; ils n'écrivent que dans `%TEMP%/am21` et `manifestes/`.

- `node mesure.mjs` : copies, paquets B et B+A′, JSON de `contexte`, `bilan.json` (recopié dans `manifestes/`) ;
  `node mesure.mjs -bis M2 M3` : rejeu sur des copies `-bis`, puis `cmp` (fichiers `-bis` retirés après comparaison).
- `node releve.mjs manifestes` : recherche de chaînes des informations critiques.
- `node rangs.mjs <M> <lot> <dépôts liés|-> <motif…>` : rang, dans `chercher --lot --max 2000`, des porteurs d'un manque.
- `node idees.mjs` : périmètre proposé des idées, `idees.json` (recopié dans `manifestes/`).

## `mesure.mjs`

```js
// AM-21 : remesure B, B+A′ selon docs/document-context-engine/mesures/remesure/protocole.md
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const BAC = 'C:/Users/33688/AppData/Local/Temp/archiforge-bacs/AM-21-20261203-075629'
const TMP = 'C:/Users/33688/AppData/Local/Temp/am21'
const OUT = join(BAC, 'docs/document-context-engine/mesures/remesure/manifestes')
const BIN = join(BAC, 'bin/archimetrics.mjs')
const BIN_CTX = 'C:/jgr/archimetrics/bin/archimetrics.mjs' // même commit 793e6d3, avec node_modules
const suffixe = process.argv[2] || ''
const seules = process.argv.slice(3)

const MISSIONS = [
  { m: 'M1', lot: 'AM-8', projet: 'archimetrics', depot: 'archimetrics', base: 'a97a48a', archi: 'e30393d', liens: [],
    cibles: ['src/analyze/script.mjs', 'src/graph.mjs', 'bin/archimetrics.mjs'] },
  { m: 'M2', lot: 'AM-9', projet: 'archimetrics', depot: 'archimetrics', base: 'edb6b7d', archi: '3f9f98a', liens: [],
    cibles: ['src/config.mjs', 'src/metrics/organisation.mjs', 'src/metrics/index.mjs'] },
  { m: 'M3', lot: 'AM-11', projet: 'archimetrics', depot: 'archimetrics', base: '086e7be', archi: 'aa66401',
    liens: ['archiforge', 'archirouteur'], cibles: [] },
  { m: 'M4', lot: 'AF-94', projet: 'archiforge', depot: 'archiforge', base: 'd42d657', archi: 'cdd8562', liens: [],
    cibles: ['src/cockpit/etat.js', 'src/cockpit/disposition.js', 'ui/src/composants/VueLot.vue',
      'ui/src/composants/element/GestesEntete.vue', 'ui/src/composants/DetailIssue.vue', 'ui/src/logique/lot.js',
      'ui/src/logique/colonne.js'] },
]

const git = (args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
function copie(source, dest, commit) {
  if (!existsSync(dest)) git(['clone', '-q', '--no-checkout', source, dest])
  git(['-C', dest, 'checkout', '-q', commit])
}
function copieAvant(source, dest, date) {
  if (!existsSync(dest)) git(['clone', '-q', '--no-checkout', source, dest])
  const c = git(['-C', dest, 'rev-list', '-1', `--before=${date}`, 'HEAD'])
  git(['-C', dest, 'checkout', '-q', c])
  return c.slice(0, 7)
}
function lance(args, bin = BIN) {
  const r = spawnSync('node', [bin, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

function paquet(x, src, budget, nom) {
  const commun = ['paquet', '--lot', x.lot, '--inclure', `archi:${x.projet}:lots/${x.lot}`, '--budget', String(budget),
    '--root', src.dep, '--archi', src.arc, ...src.liens.flatMap((d) => ['--depot', d])]
  const j = lance([...commun, '--json'])
  writeFileSync(join(OUT, `${nom}${suffixe}.json`), j.out)
  if (!suffixe) writeFileSync(join(OUT, `${nom}.txt`), lance([...commun, '--texte']).out)
  const s = JSON.parse(j.out), p = s.pack
  const motifs = {}, raisons = {}
  for (const e of p.excluded) motifs[e.reason] = (motifs[e.reason] || 0) + 1
  for (const i of p.included) { const k = i.explicit ? 'explicite' : i.reason.split(' (')[0].replace(/ n° .*/, ''); raisons[k] = (raisons[k] || 0) + 1 }
  return { code: j.code, err: j.err.trim().slice(0, 300), requete: s.requete, refsIntrouvables: s.references_introuvables,
    estime: p.budget.estimated.value ?? p.budget.estimated, limite: budget, inclus: p.included.length, raisons,
    exclus: motifs, overruns: p.overruns.length }
}

mkdirSync(OUT, { recursive: true })
const bilan = []
for (const x of MISSIONS) {
  if (seules.length && !seules.includes(x.m)) continue
  const dep = join(TMP, `${x.m}-depot${suffixe}`), arc = join(TMP, `${x.m}-archi${suffixe}`)
  copie(`C:/jgr/${x.depot}`, dep, x.base)
  copie('C:/jgr/archi', arc, x.archi)
  const date = git(['-C', arc, 'log', '-1', '--format=%aI', x.archi])
  const liens = x.liens.map((d) => ({ d, dir: join(TMP, `${x.m}-${d}${suffixe}`) }))
  const commitsLiens = liens.map(({ d, dir }) => `${d}@${copieAvant(`C:/jgr/${d}`, dir, date)}`)
  const src = { dep, arc, liens: liens.map((l) => l.dir) }
  for (const T of [4000, 8000]) {
    bilan.push({ m: x.m, config: 'B', T, liens: commitsLiens, ...paquet(x, src, T, `${x.m}-B-${T}`) })
    if (suffixe || !x.cibles.length) continue
    let c = lance(['contexte', ...x.cibles, '--budget', String(T / 2), '--json', '--root', dep])
    let depuis = 'bac'
    if (c.code !== 0) { c = lance(['contexte', ...x.cibles, '--budget', String(T / 2), '--json', '--root', dep], BIN_CTX); depuis = 'C:/jgr/archimetrics' }
    writeFileSync(join(OUT, `${x.m}-contexte-${T}.json`), c.out)
    const cout = Math.ceil(c.out.length / 4)
    let total = null, coupe = null
    try { const cj = JSON.parse(c.out); total = cj.jetons?.total ?? null; coupe = cj.coupe ?? null } catch { /* non JSON */ }
    const b = paquet(x, src, Math.max(0, T - cout), `${x.m}-BA-${T}`)
    bilan.push({ m: x.m, config: 'B+A′', T, contexte: { depuis, code: c.code, car: c.out.length, cout, total, coupe }, ...b })
  }
}
writeFileSync(join(TMP, `bilan${suffixe}.json`), JSON.stringify(bilan, null, 2))
for (const b of bilan) console.log(JSON.stringify(b))
```

## `releve.mjs`

```js
// Recherche de chaînes des informations critiques (corpus.md d'AM-12) — motifs repris d'AM-17, plus quelques motifs de code
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const dir = process.argv[2]
const P = {
  M1: { I1: /graph\.mjs|résout/i, I2: /analyzeScript|signature/i, I3: /cmd ===|sous-commande/i, I4: /contrat|schema|versionn/i,
    I5: /interdit/i, I6: /fileCodeLines|functionLines|cyclomati|seuil/i, I7: /state\.md/i },
  M2: { I1: /docMaxLines|docRequiredFrom|docLinks/, I2: /\bkey\b|limit:/, I3: /baseline|diff/i, I4: /null/,
    I5: /2 ?048|6 ?144/, I6: /organisation.*test|test.*organisation|metrics\.test|fixture/i },
  M3: { I1: /#5|#2|issue/i, I2: /AF-86|contexte\.js|context\.mjs|assembl/i, I3: /SQLite|persistance|sqlite/i, I4: /src\/llm|claude -p|D-007/i,
    I5: /AM-5|AM-8|AM-9/, I6: /onglet/i, I7: /D-034|D-007|confidential/i },
  M4: { I1: /\.filter\(|etat\.js/i, I2: /commande: null|raison/i, I3: /gestes\.js|catalogue/i, I4: /v\.autres|lot\.js/,
    I5: /\.test\.js|tests? du cockpit/i, I6: /conditions/i, I7: /SC-1/, I8: /15 fichiers|seuil de 15|fileCodeLines|seuil/i },
}
const fichiers = process.argv[3] ? [process.argv[3]] : null
for (const [m, infos] of Object.entries(P)) {
  for (const f of fichiers ?? [`${m}-B-4000.txt`, `${m}-B-8000.txt`, `${m}-BA-4000.txt`, `${m}-BA-8000.txt`, `${m}-contexte-4000.json`, `${m}-contexte-8000.json`]) {
    if (!f.startsWith(m)) continue
    const p = join(dir, f)
    if (!existsSync(p)) continue
    const t = readFileSync(p, 'utf8').split('\n')
    console.log(`\n# ${f}`)
    for (const [i, re] of Object.entries(infos)) {
      const hits = t.map((l, n) => [n + 1, l]).filter(([, l]) => re.test(l))
      console.log(`${i} ${hits.length} ${hits.slice(0, 3).map(([n, l]) => `${n}:${l.trim().slice(0, 100)}`).join(' | ')}`)
    }
  }
}
```

## `rangs.mjs`

```js
// Rang, dans `chercher --lot <id> --max 2000` (requête dérivée), des documents porteurs d'un manque
import { spawnSync } from 'node:child_process'
const BIN = 'C:/Users/33688/AppData/Local/Temp/archiforge-bacs/AM-21-20261203-075629/bin/archimetrics.mjs'
const TMP = 'C:/Users/33688/AppData/Local/Temp/am21'
const [m, lot, liens, ...motifs] = process.argv.slice(2)
const depots = liens === '-' ? [] : liens.split(',').flatMap((d) => ['--depot', `${TMP}/${m}-${d}`])
const r = spawnSync('node', [BIN, 'chercher', '--lot', lot, '--max', '2000', '--json', '--root', `${TMP}/${m}-depot`,
  '--archi', `${TMP}/${m}-archi`, ...depots], { encoding: 'utf8', maxBuffer: 1 << 28 })
const res = JSON.parse(r.stdout).results
console.log(`${m} : ${res.length} résultats`)
for (const motif of motifs) {
  const hits = res.map((x, i) => [i + 1, x]).filter(([, x]) => x.passage.artifact_id.includes(motif))
  console.log(`  ${motif} : ${hits.length ? hits.slice(0, 2).map(([i, x]) => `rang ${i} ${x.passage.artifact_id}:${(x.passage.lines || []).join('-')}`).join(' ; ') : 'aucun résultat'}`)
}
```

## `idees.mjs`

```js
// AM-21 § 8 du protocole : périmètre proposé (AF-29) contre `archimetrics chercher`, vérité = fichiers des commits du run
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const BAC = 'C:/Users/33688/AppData/Local/Temp/archiforge-bacs/AM-21-20261203-075629'
const TMP = 'C:/Users/33688/AppData/Local/Temp/am21'
const BIN = join(BAC, 'bin/archimetrics.mjs')
const ARCHI_AT = '9518a3d'
const IDEES = [
  ['20261130-1207-attentes-du-cockpit-visi', 'AF-46', 'archiforge-AF-46-20261130-1422'],
  ['20261130-1448-parcours-du-lot-en-plan', 'AF-49', 'archiforge-AF-49-20261130-1822'],
  ['20261130-1840-diff-des-commits-du-lot', 'AF-80', 'archiforge-AF-80-20261201-2304'],
  ['20261201-1248-amelioration-de-la-vue-s', 'AF-72', 'archiforge-AF-72-20261201-1412'],
  ['20261201-1359-amelioration-mesures', 'AF-75', 'archiforge-AF-75-20261201-1821'],
  ['20261201-1521-gestes-de-la-page-issue', 'AF-74', 'archiforge-AF-74-20261201-1806'],
]
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts })
const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim()

function copieAvant(depot, dest, date) {
  if (!existsSync(dest)) git(['clone', '-q', '--no-checkout', `C:/jgr/${depot}`, dest])
  const c = git(['-C', dest, 'rev-list', '-1', `--before=${date}`, '--all', '--first-parent'])
  // dernier commit de la branche principale antérieur à la date
  const principale = git(['-C', dest, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD']).replace('origin/', '')
  const c2 = git(['-C', dest, 'rev-list', '-1', `--before=${date}`, `origin/${principale}`]) || c
  git(['-C', dest, 'checkout', '-q', c2])
  return c2.slice(0, 7)
}

const gitAf29 = {
  commit: (d, r) => { const x = run('git', ['-C', d, 'rev-parse', r]); return x.status === 0 ? x.stdout.trim() : null },
  chercherTermes: (d, termes) => {
    const r = run('git', ['-C', d, 'grep', '-o', '-z', '-F', '-I', ...termes.flatMap((t) => ['-e', t])])
    if (r.status === 1) return ''
    if (r.status !== 0) throw new Error(`git grep : ${r.stderr.trim()}`)
    return r.stdout
  },
}

const sortie = []
for (const [id, lot, runId] of IDEES) {
  const brut = git(['-C', 'C:/jgr/archi', 'show', `${ARCHI_AT}:idees/${id}.md`])
  const date = brut.match(/^date:\s*(\S+)/m)[1] + ':00+01:00'
  const texte = brut.replace(/^---[\s\S]*?\n---\n/, '').trim()
  const dirs = {}, commits = {}
  for (const d of ['archiforge', 'archimetrics', 'archirouteur', 'archi']) {
    dirs[d] = join(TMP, `I-${lot}-${d}`)
    commits[d] = copieAvant(d, dirs[d], date)
  }
  // AF-29 depuis la copie d'ArchiForge
  const mod = await import(pathToFileURL(join(dirs.archiforge, 'src/analyse/perimetre.js')).href)
  const af29 = mod.perimetreDeLIdee({ id, texte, lot, depot: dirs.archiforge, git: gitAf29, cache: new Map() })
  // chercher
  const r = run('node', [BIN, 'chercher', texte, '--root', dirs.archiforge, '--depot', dirs.archimetrics, '--depot',
    dirs.archirouteur, '--archi', dirs.archi, '--max', '2000', '--json'])
  let res = []
  try { res = JSON.parse(r.stdout).results } catch { /* sortie non JSON */ }
  const vus = []
  for (const x of res) {
    const a = x.passage.artifact_id
    if (!a.startsWith('git:')) continue
    const [, projet, ...p] = a.split(':')
    const f = `${projet.replace(/^I-AF-\d+-/, '')}:${p.join(':')}`
    if (!vus.includes(f)) vus.push(f)
    if (vus.length === 15) break
  }
  // vérité : fichiers des commits du run
  const rj = JSON.parse(readFileSync(`C:/jgr/archi/runs/${runId}.json`, 'utf8'))
  const verite = new Set()
  for (const c of rj.commits) {
    const sha = c.split(' ')[0]
    for (const f of git(['-C', dirs.archiforge, 'show', '--name-only', '--format=', sha]).split('\n').filter(Boolean)) verite.add(f)
  }
  verite.delete(`docs/${lot}-criteres.md`)
  const af = af29.perimetre_propose.map((e) => e.chemin).filter((c) => c !== `docs/${lot}-criteres.md`)
  const afConcrets = af.filter((c) => c !== 'test/**')
  const ch = vus.filter((f) => f.startsWith('archiforge:')).map((f) => f.slice('archiforge:'.length))
  const V = [...verite]
  const mesure = (liste) => ({ n: liste.length, vrais: liste.filter((c) => verite.has(c)), faux: liste.filter((c) => !verite.has(c)).length })
  sortie.push({ id, lot, date, commits, requeteCar: texte.length, verite: V,
    af29: { entrees: af, notes: af29.perimetre_notes, ...mesure(afConcrets), testsCouverts: af.includes('test/**') ? V.filter((c) => c.startsWith('test/')).length : 0 },
    chercher: { code: r.status, liste: vus, premierDepot: vus[0]?.split(':')[0] ?? null, ...mesure(ch), horsDepot: vus.length - ch.length } })
}
writeFileSync(join(TMP, 'idees.json'), JSON.stringify(sortie, null, 2))
for (const s of sortie) {
  console.log(`${s.lot} vérité ${s.verite.length} | AF-29 ${s.af29.n} entrées concrètes, vrais ${s.af29.vrais.length} [${s.af29.vrais.join(', ')}], faux ${s.af29.faux}, test/** couvre ${s.af29.testsCouverts} | chercher ${s.chercher.liste.length}, vrais ${s.chercher.vrais.length} [${s.chercher.vrais.join(', ')}], faux ${s.chercher.faux + s.chercher.horsDepot} (dont autre dépôt ${s.chercher.horsDepot}), 1er dépôt ${s.chercher.premierDepot}`)
}
```

