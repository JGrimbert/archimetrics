# Annexe — scripts de mesure (AM-12)

Scripts exécutés hors du dépôt (dossier temporaire), en lecture seule, Node v24.14.1. Recopiés ici pour la
reproductibilité ; ils ne font pas partie du code d'ArchiMetrics et ne sont ni testés ni livrés.

## `mesure.mjs` — prompt initial, premier tour, session

```js
// AM-12 : mesure du prompt initial des sessions de bac (lecture seule).
// Usage : node mesure.mjs <dossier de sortie> <id>=<transcription.jsonl>...
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [out, ...pairs] = process.argv.slice(2)
const est = (s) => Math.ceil(s.length / 4) // règle d'ArchiMetrics (src/contexte/model.mjs:12) et d'AF-86

function lignes(file) {
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => {
    try { return JSON.parse(l) } catch { return null }
  }).filter(Boolean)
}

function texteUser(e) {
  const c = e.message?.content
  if (typeof c === 'string') return c
  if (Array.isArray(c)) return c.filter((p) => p.type === 'text').map((p) => p.text).join('\n')
  return ''
}

const MARQUES = [
  ['consignes', /^Session lancée/m],
  ['fiche', /^Fiche du lot/m],
  ['extraits', /^Extraits cités/m],
  ['paquet', /^(Paquet de contexte|Contexte de code|# Contexte|Paquet ArchiMetrics)/m],
]

function sections(prompt) {
  const pos = MARQUES.map(([n, re]) => [n, prompt.search(re)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1])
  return pos.map(([n, i], k) => {
    const fin = k + 1 < pos.length ? pos[k + 1][1] : prompt.length
    const txt = prompt.slice(i, fin)
    return { section: n, caracteres: txt.length, jetons_estimes: est(txt) }
  })
}

function mesure(id, file) {
  const es = lignes(file)
  const u = es.find((e) => e.type === 'user' && texteUser(e).includes('Session lancée'))
  const prompt = u ? texteUser(u) : ''
  const assist = es.filter((e) => e.type === 'assistant' && e.message?.usage)
  const u0 = assist[0]?.message.usage ?? {}
  const total = { entree: 0, cache_creation: 0, cache_lecture: 0, sortie: 0, ids: new Set() }
  for (const a of assist) {
    const mid = a.message.id
    if (total.ids.has(mid)) continue // un message découpé en plusieurs lignes porte le même usage
    total.ids.add(mid)
    const us = a.message.usage
    total.entree += us.input_tokens ?? 0
    total.cache_creation += us.cache_creation_input_tokens ?? 0
    total.cache_lecture += us.cache_read_input_tokens ?? 0
    total.sortie += us.output_tokens ?? 0
  }
  writeFileSync(join(out, `${id}.prompt.txt`), prompt)
  return {
    id,
    transcription: file.replace(/^.*projects[\\/]/, '~/.claude/projects/'),
    prompt_caracteres: prompt.length,
    prompt_jetons_estimes: est(prompt),
    sections: sections(prompt),
    premier_tour_reel: {
      input_tokens: u0.input_tokens, cache_creation_input_tokens: u0.cache_creation_input_tokens,
      cache_read_input_tokens: u0.cache_read_input_tokens,
      total: (u0.input_tokens ?? 0) + (u0.cache_creation_input_tokens ?? 0) + (u0.cache_read_input_tokens ?? 0),
    },
    session_reelle: { appels: total.ids.size, entree: total.entree, cache_creation: total.cache_creation,
      cache_lecture: total.cache_lecture, sortie: total.sortie },
  }
}

const res = pairs.map((p) => { const i = p.indexOf('='); return mesure(p.slice(0, i), p.slice(i + 1)) })
writeFileSync(join(out, 'mesures.json'), JSON.stringify(res, null, 2))
console.log(JSON.stringify(res, null, 2))
```

## `outils.mjs` — appels d'outils et fichiers lus

```js
// AM-12 : appels d'outils d'une transcription (lecture seule). Usage : node outils.mjs <id>=<jsonl>...
import { readFileSync } from 'node:fs'
for (const p of process.argv.slice(2)) {
  const i = p.indexOf('='); const id = p.slice(0, i)
  const noms = {}; const lus = new Set()
  for (const l of readFileSync(p.slice(i + 1), 'utf8').split('\n')) {
    let e; try { e = JSON.parse(l) } catch { continue }
    if (e.type !== 'assistant' || !Array.isArray(e.message?.content)) continue
    for (const c of e.message.content) {
      if (c.type !== 'tool_use') continue
      noms[c.name] = (noms[c.name] ?? 0) + 1
      if (c.name === 'Read' && c.input?.file_path) lus.add(c.input.file_path.replace(/\\/g, '/').replace(/^.*?(archiforge-bacs\/[^/]+\/|jgr\/)/i, ''))
    }
  }
  console.log(id, JSON.stringify(noms), 'fichiers lus par Read :', lus.size, [...lus].join(' '))
}
```
