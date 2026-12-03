# AM-20 — critères d'acceptation

- [x] Réponse factice valide : sortie conforme à `archimetrics.idees-synthese/1` (test)
  — `src/idees/synthese.mjs` (`synthetiser`), schéma `REPONSE` de `src/idees/schema.mjs`. Test : `test/idees.test.mjs` (« réponse factice valide », « dossier lu sur l'entrée standard »).
- [x] Ancrage ou id absent du dossier dans la réponse : rejet, réessai, puis `invalide` code 3 (test)
  — `controle(dossier)` passé en `check` à `completeJson`. Tests : « ancrage inventé : rejet, réessais, puis invalide code 3 » (3 appels, `raison` qui nomme l'ancrage), « id inconnu rejeté, puis réponse corrigée acceptée au réessai » (et `invalide` sans correction).
- [x] Fournisseur injoignable : `indisponible` code 3, aucun appel distant tenté (test)
  — erreur du fournisseur → `{ statut: "indisponible", raison }`. Test : « fournisseur injoignable » (toutes les URL appelées sur `http://127.0.0.1:11434/`, `fetch` global piégé et jamais appelé).
- [x] `--allow-remote` refusé par cette sous-commande (test)
  — `lireOptions` dans `src/idees/cli.mjs` : code 2 avant toute lecture ; pas d'option d'adresse (`--base-url` inconnue, code 2) ; `createProvider(..., { allowRemote: false })`. Test : « --allow-remote refusé par la sous-commande, sans appel ».
- [x] Banc exécuté sur Ollama local : part de verdicts justes et durée consignées dans `docs/AM-20-criteres.md`
  — voir « Banc » ci-dessous : **20/21 verdicts justes (0,95)**, **27,6 s par dossier** en moyenne (qwen3:4b-instruct-2507-q4_K_M).
- [x] Docs et schéma à jour ; `docs/AM-20-criteres.md` coché avec preuves
  — `schemas/idees-synthese.md`, `docs/idees-synthese.md`, README (section « Synthèse d'idées voisines »), en-tête de `bin/archimetrics.mjs`.
- [x] `node --test` vert
  — 188/188 (`node --test`, après une jonction `node_modules` → `C:\jgr\archimetrics\node_modules` dans le bac, non suivie par Git) ; aucun appel à Ollama (fournisseur factice).

## Banc

Commande : `node bin/archimetrics.mjs idees-synthese --banc test/fixtures/idees/ --json`, Ollama local
(`http://127.0.0.1:11434`, fenêtre de contexte 4 096), modèle `qwen3:4b-instruct-2507-q4_K_M`, température 0, graine
42, le 2026-12-03. Deux exécutions (deuxième itération du budget) :

| Dossier | Voisines | 1ʳᵉ exécution | 2ᵉ exécution (prompt précisé) |
|---|--:|---|---|
| `distinct-forme-json` | 3 | 3/3, 26,8 s | 3/3, 18,6 s |
| `distinct-project-id` | 3 | 3/3, 28,7 s | 3/3, 21,1 s |
| `famille-controle` (D-130) | 5 | 5/5, 51,2 s | 5/5, 39,5 s |
| `famille-node-modules` (D-130) | 5 | 5/5, 58,8 s | 5/5, 46,1 s |
| `lie-code-passages` | 3 | 2/3, 35,2 s | 2/3, 25,0 s |
| `mixte-remplissage` | 2 | 2/2, 21,2 s | 2/2, 15,5 s |
| **Total** | 21 | **20/21 (0,95)**, 221,9 s, moyenne 37,0 s | **20/21 (0,95)**, 165,8 s, moyenne 27,6 s |

- Toutes les réponses valides au premier essai (aucun réessai, aucun `invalide`, aucun `indisponible`).
- Le verdict faux (les deux fois) : `20261203-0404-inventaire-documentaire` jugé « même-sujet » que le pivot
  `20261203-0744-le-code-pese-68-a-85-des` ; l'attendu (« liés ») est mon jugement : l'une mesure le poids du code dans
  les passages, l'autre propose d'y faire entrer le code. Discutable.
- 1ʳᵉ exécution : sur les dossiers **sans** doublon (`distinct-project-id`, `lie-code-passages`), le texte « fusionné »
  mêlait les voisines distinctes (script `controle`, `node_modules`…). Le prompt précise depuis : titre et texte
  reprennent les seules voisines du groupe, le pivot seul si le groupe est vide. 2ᵉ exécution : textes de ces dossiers
  = le pivot, verdicts inchangés.
- Durées : la 1ʳᵉ exécution comprend le chargement du modèle ; la durée croît avec le nombre de voisines (≈ 15 s pour
  2, ≈ 40–46 s pour 5).

Textes fusionnés de la 2ᵉ exécution (pour le contrôle de l'auteur : utilisables sans réécriture ?) :

- **famille-controle** — « Script npm « controle » absent d'ArchiMetrics » : « Les consignes de session demandent
  `npm run controle` (AF-83), mais le package.json d'ArchiMetrics n'a pas ce script. Le contrôle est effectué par
  `node --test` et `archimetrics diff`, ou via un diff sur la branche main. Le script est absent dans les versions du
  dépôt, et ne figure que dans les définitions de `test` et `self`. » (dernière phrase maladroite)
- **famille-node-modules** — « Problème d'absence de node_modules dans les bacs d'ArchiForge » : « Les bacs
  d'ArchiForge ne disposent pas de node_modules, ce qui fait échouer les tests typescript (comme pour AM-17, AM-11 ou
  les lots). Le worktree créé par git ne recopie pas ce dossier, qui est ignoré par Git. Pour corriger ce problème,
  ArchiForge devrait préparer chaque bac à la création, en copiant les dépendances depuis le dépôt source ou en lançant
  npm ci (si le réseau est disponible). »
- **mixte-remplissage** — texte du pivot repris presque tel quel (les deux idées sont quasi identiques).

## Contrôles

- `archimetrics diff --base main` : 0 violation ajoutée, 0 résorbée.
- `npm run controle` (AF-83) : script absent du `package.json` d'ArchiMetrics (c'est la famille `famille-controle` du
  banc) ; contrôle fait par `node --test` et `archimetrics diff --base main`.

## Attendus de tests changés

Aucun : nouvelle sous-commande, nouveau fichier de tests.

## Fichiers hors du périmètre indicatif

Aucun.
