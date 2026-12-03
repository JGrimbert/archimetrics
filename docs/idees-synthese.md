# `archimetrics idees-synthese` — synthèse d'un groupe d'idées voisines par le LLM local (AM-20)

D-131 (b), étape 2 : après le dossier déterministe d'`archi idee rassembler` (F-36, étape 1), un petit modèle local lit
le dossier et rend un **avis structuré** : quelles voisines parlent du même sujet que le pivot, et une idée fusionnée
prête à corriger. L'avis n'est jamais bloquant ; rien ne sort de la machine. ArchiForge (AF-98) l'appellera ; le
cockpit le montre à l'auteur, qui décide (`archi idee rattacher`).

## Usage

```
archimetrics idees-synthese <dossier.json | -> [--json] [--model <m>] [--delai <ms>] [--retries <n>]
archimetrics idees-synthese --banc <dossier de fixtures> [--json] [--model <m>] [--delai <ms>] [--retries <n>]
```

| Option | Défaut | Sens |
|---|---|---|
| `<dossier.json>` · `-` | — | dossier `archi.idee-dossier/1` (fichier, ou entrée standard) |
| `--json` | non | sortie `archimetrics.idees-synthese/1` ([schéma](../schemas/idees-synthese.md)) ; sinon texte lisible |
| `--model` | `qwen3:4b-instruct-2507-q4_K_M` | modèle Ollama (D-007) |
| `--delai` | 180 000 | délai d'un appel, en ms ; dépassé : `indisponible` |
| `--retries` | 2 | réessais après une réponse rejetée |
| `--banc` | — | exécute le banc sur un dossier de fixtures (voir plus bas) |

Codes : **0** avis rendu (ou banc exécuté) ; **2** usage, dossier illisible ou d'un autre schéma, `--allow-remote` ;
**3** repli `indisponible` ou `invalide` (JSON `{ schema, statut, raison }` sur la sortie standard avec `--json`).

## Ce que fait la commande

1. **Lecture** du dossier ; schéma `archi.idee-dossier/1`, `pivot.id` et `voisines` exigés (sinon code 2, aucun appel).
2. **Prompt court** ([src/idees/prompt.mjs](../src/idees/prompt.mjs)) : le dossier réduit à `projet`, puis pour le
   pivot et chaque voisine `id`, `titre`, `texte` (espaces repliés, 700 caractères au plus), `ancrages` (les `ref`) et,
   pour les voisines, les mots partagés avec le pivot. Scores, dates, lots, revues et matrice restent dehors : ils
   servent l'auteur, pas le jugement du modèle.
3. **`completeJson`** (adaptateur Ollama d'AM-3, température 0, graine 42) avec le schéma `REPONSE`
   ([src/idees/schema.mjs](../src/idees/schema.mjs)), passé aussi à Ollama dans `format`.
4. **Contrôle de cohérence** : tout id (`paires[].a|b`, `groupe[]`) et tout ancrage doivent venir du dossier ; une paire
   ne relie pas un id à lui-même. Une réponse rejetée repart au modèle avec ses erreurs (`--retries` fois).
5. **Sortie** : la réponse validée, plus `pivot`, `modele`, `dureeMs`, `essais`.

## Toujours local

Le fournisseur est construit par `createProvider` (garde de `src/llm/provider.mjs`) avec Ollama sur
`http://127.0.0.1:11434` et `allowRemote: false` ; la sous-commande n'a pas d'option d'adresse, et `--allow-remote` est
refusé avant toute lecture (code 2). Ollama absent ou lent : `indisponible`, jamais de repli vers un autre fournisseur.

## Banc

`archimetrics idees-synthese --banc test/fixtures/idees/` lit chaque `<nom>.dossier.json` et son `<nom>.attendu.json`
(`{ groupe: [ids des voisines du même sujet que le pivot], note }`). Un verdict pivot ↔ voisine est **juste** si
« même-sujet » ⇔ voisine du groupe attendu ; « liés » et « distincts » valent l'un pour l'autre (le banc mesure la
détection des doublons). À défaut de paire pour une voisine, l'appartenance à `groupe` tient lieu de verdict. Le banc
rend la part de verdicts justes, la durée totale, la durée par dossier, et pour chaque dossier le texte fusionné
(à juger par l'auteur : utilisable sans réécriture ?).

Fixtures (dossiers rendus par `archi idee rassembler <id> --json --max n` sur l'état d'archi d'avant F-37, où les idées
étaient encore suivies — `git archive de3aed2^1`, lu dans un dossier temporaire) :

| Cas | Pivot | Voisines | Attendu |
|---|---|---|---|
| `famille-controle` | `20261203-0744-script-npm-controle-abse` | 5 | toutes même sujet (famille de D-130) |
| `famille-node-modules` | `20261203-0744-node-modules-absent-des` | 5 | toutes même sujet (famille de D-130) |
| `mixte-remplissage` | `20261203-0346-remplissage-du-budget-au` | 2 | le doublon `-0348-…` ; « coût réel du JSON » distinct |
| `lie-code-passages` | `20261203-0744-le-code-pese-68-a-85-des` | 3 | aucune (inventaire documentaire : lié) |
| `distinct-forme-json` | `20261203-0810-forme-du-json-de-paquet` | 3 | aucune |
| `distinct-project-id` | `20261203-0906-project-id-d-un-depot-li` | 3 | aucune (voisines : la famille « controle ») |

Résultat d'une exécution réelle : [docs/AM-20-criteres.md](AM-20-criteres.md).

## Tests

[test/idees.test.mjs](../test/idees.test.mjs) : fournisseur factice (faux `fetch` Ollama), `fetch` global piégé —
aucun appel à Ollama dans `node --test`.
