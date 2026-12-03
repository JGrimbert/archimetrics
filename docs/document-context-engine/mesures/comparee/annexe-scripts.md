# Annexe : scripts de la mesure comparée (AM-17)

Scripts lancés depuis `%TEMP%/am17` (hors du dépôt), recopiés ici tels qu'exécutés. Aucun LLM, aucun réseau ;
ils clonent localement (`git clone` puis `checkout`), lancent `archimetrics paquet`, `contexte` et `chercher`, et
n'écrivent que dans `%TEMP%/am17` et `manifestes/`.

- `node mesure.mjs` : copies, paquets B et B+A′, JSON de `contexte`, `bilan.json` ; `node mesure.mjs -bis` : rejeu sur
  des copies `-bis` (paquets B seuls), puis `cmp manifestes/<M>-B-<T>-bis.json manifestes/<M>-B-<T>.json`.
- `node inclus.mjs manifestes` : passages inclus et premiers exclus pour `budget`.
- `node releve.mjs manifestes` : recherche de chaînes des informations critiques (relevé, puis lecture).
- `node rangs.mjs <M> <lot> <requête> <motif…>` : rang, dans `chercher --max 2000`, des documents porteurs d'un manque.

Écart au protocole : `contexte` est lancé depuis `C:/jgr/archimetrics` (même commit `2898831`), le bac n'ayant pas
`node_modules` (`typescript` introuvable : premier essai en échec, gardé dans le récit du rapport).

## `mesure.mjs`

```js
// AM-17 : mesure B et B+A′ selon docs/document-context-engine/mesures/comparee/protocole.md
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const BAC = 'C:/Users/33688/AppData/Local/Temp/archiforge-bacs/AM-17-20261203-025436'
const TMP = 'C:/Users/33688/AppData/Local/Temp/am17'
const OUT = join(BAC, 'docs/document-context-engine/mesures/comparee/manifestes')
const BIN = join(BAC, 'bin/archimetrics.mjs')
const BIN_CTX = 'C:/jgr/archimetrics/bin/archimetrics.mjs'  // même commit 2898831, avec node_modules (typescript)
const suffixe = process.argv[2] || ''  // copie de rejeu : « -bis »

const MISSIONS = [
  { m: 'M1', lot: 'AM-8', projet: 'archimetrics', depot: 'archimetrics', base: 'a97a48a', archi: 'e30393d',
    cibles: ['src/analyze/script.mjs', 'src/graph.mjs', 'bin/archimetrics.mjs'] },
  { m: 'M2', lot: 'AM-9', projet: 'archimetrics', depot: 'archimetrics', base: 'edb6b7d', archi: '3f9f98a',
    cibles: ['src/config.mjs', 'src/metrics/organisation.mjs', 'src/metrics/index.mjs'] },
  { m: 'M3', lot: 'AM-11', projet: 'archimetrics', depot: 'archimetrics', base: '086e7be', archi: 'aa66401', cibles: [] },
  { m: 'M4', lot: 'AF-94', projet: 'archiforge', depot: 'archiforge', base: 'd42d657', archi: 'cdd8562',
    cibles: ['src/cockpit/etat.js', 'src/cockpit/disposition.js', 'ui/src/composants/VueLot.vue',
      'ui/src/composants/element/GestesEntete.vue', 'ui/src/composants/DetailIssue.vue', 'ui/src/logique/lot.js',
      'ui/src/logique/colonne.js'] },
]

function copie(source, dest, commit) {
  if (!existsSync(dest)) execFileSync('git', ['clone', '-q', '--no-checkout', source, dest])
  execFileSync('git', ['-C', dest, 'checkout', '-q', commit])
}

function lance(args, bin = BIN) {
  const r = spawnSync('node', [bin, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

function chantier(archiDir, lot) {
  const t = readFileSync(join(archiDir, 'lots', `${lot}.md`), 'utf8')
  return t.match(/^chantier:\s*(.*)$/m)[1].trim()
}

function paquet(x, dep, arc, requete, budget, nom) {
  const commun = ['paquet', '--requete', requete, '--lot', x.lot, '--inclure', `archi:${x.projet}:lots/${x.lot}`,
    '--budget', String(budget), '--root', dep, '--archi', arc]
  const j = lance([...commun, '--json'])
  const t = lance([...commun, '--texte'])
  writeFileSync(join(OUT, `${nom}${suffixe}.json`), j.out)
  if (!suffixe) writeFileSync(join(OUT, `${nom}.txt`), t.out)
  const p = JSON.parse(j.out)
  const motifs = {}
  for (const e of p.excluded) motifs[e.reason] = (motifs[e.reason] || 0) + 1
  return { code: j.code, err: j.err.trim().slice(0, 200), estime: p.budget.estimated.value ?? p.budget.estimated,
    limite: budget, inclus: p.included.length, exclus: motifs, overruns: p.overruns.length,
    docs: p.included.map((i) => `${i.passage?.artifact_id ?? i.artifact_id}:${(i.passage?.lines ?? i.lines ?? []).join('-')}`) }
}

mkdirSync(OUT, { recursive: true })
const bilan = []
for (const x of MISSIONS) {
  const dep = join(TMP, `${x.m}-depot${suffixe}`), arc = join(TMP, `${x.m}-archi${suffixe}`)
  copie(`C:/jgr/${x.depot}`, dep, x.base)
  copie('C:/jgr/archi', arc, x.archi)
  const requete = chantier(arc, x.lot)
  for (const T of [4000, 8000]) {
    bilan.push({ m: x.m, config: 'B', T, requete, ...paquet(x, dep, arc, requete, T, `${x.m}-B-${T}`) })
    if (suffixe || !x.cibles.length) continue
    const c = lance(['contexte', ...x.cibles, '--budget', String(T / 2), '--json', '--root', dep], BIN_CTX)
    writeFileSync(join(OUT, `${x.m}-contexte-${T}.json`), c.out)
    const cout = Math.ceil(c.out.length / 4)
    let total = null
    try { total = JSON.parse(c.out).jetons?.total ?? null } catch { /* sortie non JSON */ }
    const reste = Math.max(0, T - cout)
    const b = paquet(x, dep, arc, requete, reste, `${x.m}-BA-${T}`)
    bilan.push({ m: x.m, config: 'B+A′', T, contexte: { code: c.code, car: c.out.length, cout, total, err: c.err.trim().slice(0, 200) }, ...b })
  }
}
writeFileSync(join(TMP, `bilan${suffixe}.json`), JSON.stringify(bilan, null, 2))
for (const b of bilan) console.log(JSON.stringify({ ...b, docs: b.docs.length }))
```

## `inclus.mjs`

```js
// Liste les passages inclus de chaque manifeste (document:lignes, jetons, section, explicite)
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const dir = process.argv[2]
for (const f of readdirSync(dir).filter((n) => /-(B|BA)-\d+\.json$/.test(n)).sort()) {
  const p = JSON.parse(readFileSync(join(dir, f), 'utf8'))
  console.log(`\n## ${f} estimé=${JSON.stringify(p.budget.estimated)} limite=${JSON.stringify(p.budget.limit ?? p.budget.max)}`)
  for (const i of p.included) {
    const q = i.passage ?? i
    console.log(` ${i.explicit ? 'E' : ' '} ${q.artifact_id}:${q.lines ? q.lines.join('-') : q.pointer} ${q.tokens?.value ?? q.tokens} § ${(q.section || []).join(' › ').slice(0, 70)}`)
  }
  const top = p.excluded.filter((e) => e.reason === 'budget').slice(0, 4)
  for (const e of top) { const q = e.passage ?? e; console.log(`   [budget] ${q.artifact_id}:${q.lines ? q.lines.join('-') : q.pointer} § ${(q.section || []).join(' › ').slice(0, 60)}`) }
}
```

## `releve.mjs`

```js
// Recherche de chaînes des informations critiques (corpus.md d'AM-12) dans les textes assemblés et les JSON de A′
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const dir = process.argv[2]
const P = {
  M1: { I1: /graph\.mjs|résout/i, I2: /analyzeScript|signature/i, I3: /cmd ===|sous-commande/i, I4: /contrat|schema|versionn/i,
    I5: /interdit/i, I6: /fileCodeLines|functionLines|cyclomati|seuil/i, I7: /state\.md/i },
  M2: { I1: /docMaxLines|docRequiredFrom|docLinks/, I2: /\bkey\b|limit:/, I3: /baseline|diff/i, I4: /null/,
    I5: /2 ?048|6 ?144/, I6: /organisation.*test|test.*organisation|metrics\.test|fixture/i },
  M3: { I1: /#5|#2|issue/i, I2: /AF-86|contexte|assembl/i, I3: /SQLite|persistance/i, I4: /src\/llm|claude -p|D-007/i,
    I5: /AM-5|AM-8|AM-9/, I6: /onglet/i, I7: /D-034|D-007|confidential/i },
  M4: { I1: /\.filter\(|etat\.js/i, I2: /commande: null|raison/i, I3: /gestes\.js|catalogue/i, I4: /v\.autres|lot\.js/,
    I5: /\.test\.js|tests? du cockpit/i, I6: /conditions/i, I7: /SC-1/, I8: /15 fichiers|fileCodeLines|seuil/i },
}
for (const [m, infos] of Object.entries(P)) {
  for (const f of [`${m}-B-4000.txt`, `${m}-B-8000.txt`, `${m}-contexte-8000.json`]) {
    const p = join(dir, f)
    if (!existsSync(p)) continue
    const t = readFileSync(p, 'utf8').split('\n')
    console.log(`\n# ${f}`)
    for (const [i, re] of Object.entries(infos)) {
      const hits = t.map((l, n) => [n + 1, l]).filter(([, l]) => re.test(l))
      console.log(`${i} ${hits.length} ${hits.slice(0, 3).map(([n, l]) => `${n}:${l.trim().slice(0, 110)}`).join(' | ')}`)
    }
  }
}
```

## `rangs.mjs`

```js
// Rang, dans la recherche d'AM-15 (même requête, même --lot), des documents porteurs d'une information manquante
import { spawnSync } from 'node:child_process'
const BIN = 'C:/Users/33688/AppData/Local/Temp/archiforge-bacs/AM-17-20261203-025436/bin/archimetrics.mjs'
const TMP = 'C:/Users/33688/AppData/Local/Temp/am17'
const [m, lot, requete, ...motifs] = process.argv.slice(2)
const r = spawnSync('node', [BIN, 'chercher', requete, '--lot', lot, '--max', '2000', '--json',
  '--root', `${TMP}/${m}-depot`, '--archi', `${TMP}/${m}-archi`], { encoding: 'utf8', maxBuffer: 1 << 28 })
const res = JSON.parse(r.stdout).results
console.log(`${m} : ${res.length} résultats`)
for (const motif of motifs) {
  const hits = res.map((x, i) => [i + 1, x]).filter(([, x]) => x.passage.artifact_id.includes(motif))
  console.log(`  ${motif} : ${hits.length ? hits.slice(0, 3).map(([i, x]) => `rang ${i} ${x.passage.artifact_id}:${(x.passage.lines || []).join('-')} score ${x.score}`).join(' ; ') : 'aucun résultat'}`)
}
```
