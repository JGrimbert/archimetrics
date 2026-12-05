# AM-22 — critères d'acceptation

- [x] Une réponse factice valide donne une sortie conforme à `archimetrics.usages-concernes/1`, dans les deux sens (test).
  — `concernes` (`src/usages/concernes.mjs`), schéma `REPONSE` (`src/usages/schema.mjs`). Tests `test/usages.test.mjs` : « réponse factice valide, sens cas », « réponse factice valide, sens idee, entrée standard (-) ; liste vide = avis (code 0) », « au plus 10 propositions ».
- [x] Une `ref` hors des candidats, ou en double, dans la réponse → rejet, réessai, puis `invalide` avec le code 3 (test).
  — `controle(entree)` passé en `check` à `completeJson`. Tests : « ref hors des candidats : rejet, réessais, puis invalide code 3 » (3 appels), « ref en double ou raison vide : rejet ; réponse corrigée acceptée au réessai ».
- [x] Fournisseur injoignable → `indisponible` avec le code 3, sans aucun appel distant tenté (test).
  — Test « fournisseur injoignable » : sortie `{ schema, statut, raison }`, toutes les URL sur `http://127.0.0.1:11434/`, `fetch` global piégé et jamais appelé.
- [x] `--allow-remote` → refus avec le code 2 (test).
  — `lireOptions` (`src/usages/cli.mjs`), avant toute lecture ; `--base-url` inconnue (code 2) ; `createProvider(..., { allowRemote: false })`. Test « --allow-remote refusé avec le code 2, sans appel ».
- [x] Entrée invalide (sens inconnu, sorte qui ne va pas avec le sens, plus de 200 candidats, résumé trop long) → code 2, nommé (test).
  — `erreursEntree` (`src/usages/schema.mjs`). Tests « entrée invalide (…) » : sens inconnu, sorte hors du sens (deux cas), ref en double, aucun candidat, 201 candidats, résumé de 301 caractères, JSON illisible ; chacun code 2, motif nommé sur la sortie d'erreur, aucun appel.
- [x] Banc exécuté sur l'Ollama local : rappel, faux positifs et durée consignés dans `docs/AM-22-criteres.md`, avec la fixture à 100 candidats environ.
  — voir « Banc » ci-dessous.
- [x] Docs et schéma à jour ; `docs/AM-22-criteres.md` coché avec ses preuves.
  — `schemas/usages-concernes.md` (entrée, sortie, repli, banc), `docs/usages-concernes.md` (usage, fonctionnement, limites, banc), `README.md` (§ « Liens proposés par le LLM local »), en-tête de `bin/archimetrics.mjs`.
- [x] `node --test` vert.
  — 206/206 (`node --test`, après `npm ci` dans le bac : `node_modules` absent, cause des échecs du verdict précédent) ; aucun appel à Ollama (fournisseur factice, `fetch` global piégé). Garde-fous : `node bin/archimetrics.mjs check --no-git` → aucune violation nouvelle (`npm run controle` n'existe pas dans ArchiMetrics).

## Banc

Commande : `node bin/archimetrics.mjs usages-concernes --banc test/fixtures/usages/ --json`, Ollama local
(`http://127.0.0.1:11434`), modèle `qwen3:4b-instruct-2507-q4_K_M`, température 0, graine 42, le 2026-12-05.
Fenêtre de contexte réglée par entrée (`num_ctx`, voir `docs/usages-concernes.md`) : sans ce réglage, Ollama travaille
à 4 096 jetons (`/api/ps`) et tronque sans le dire les prompts des fixtures à 24 et 100 candidats.

Deux passages : le premier sur les 6 fixtures (`--delai` 180 000 par défaut) ; le second avec `--delai 600000` sur les
3 fixtures en repli au premier (copiées dans un dossier temporaire).

| Fixture | Sens | Candidats | `num_ctx` | Statut | Rappel | Faux positifs | Durée |
|---|---|--:|--:|---|--:|--:|--:|
| `cas-noter-un-use-case` | cas | 24 | 8 192 | ok (2 essais) | 3/4 | 0/6 | 167,5 s |
| `cas-noter-une-idee` | cas | 17 | 4 096 | ok (2 essais) | 2/3 | 0/4 | 104,7 s |
| `cas-noter-une-idee-100` | cas | 100 | 12 288 | 1ᵉʳ : indisponible (délai 180 s) ; 2ᵉ : ok (1 essai) | 2/3 | 0/4 | 194,7 s |
| `idee-qwen-4-hors-sujet` | idee | 4 | 4 096 | ok, **liste vide** | 0/0 | 0/4 | 1,4 s |
| `idee-refus-voisine` | idee | 4 | 4 096 | indisponible aux deux passages (180 s, puis `fetch failed` à 307 s) | 0/1 | 0/2 | — |
| `idee-faux-positifs-titres` | idee | 4 | 4 096 | indisponible aux deux passages (180 s, puis 307 s) | 0/1 | 0/2 | — |
| **Total (avis rendus)** | | | | 4/6 fixtures | **7/10 (0,70)** | **0/18** | moyenne 117 s |

Cause des deux replis, établie après le banc : le modèle **boucle** dans une `raison` (chaîne jamais close, 6 563
caractères quand on borne la sortie). La sortie est désormais bornée (`num_predict` 1 536, `src/usages/cli.mjs`).
Relancée seule (`--retries 0`), `idee-refus-voisine` donne `invalide` (« JSON illisible : Unterminated string ») en 95 s,
au lieu d'un blocage. Le sens `idee` ne rend donc pas d'avis utile sur ces deux fixtures ; le banc complet n'a pas été
rejoué après la borne, faute de temps (budget de 60 min).

Lecture :
- **Faux positifs : 0** sur toutes les exclues. Qwen 4, typecheck du bac, aiguillage de « lot cadre » et `suites.json`
  ne sont jamais proposés ; l'idée Qwen 4 (sens `idee`) ne rend aucun cas (liste vide, 1,4 s). L'erreur du
  rapprochement par mots du 2026-12-05 n'est pas refaite.
- En sens `cas`, le modèle est **large** : 7 à 8 propositions, dont des candidats voisins non notés par le banc
  (AF-134, 20261205-1450, 20261205-1427, 20261205-1529, 20261203-1331). Certaines raisons sont faibles (« suivi des
  idées via un LLM local » pour « Suivi tokens et temps »). À juger par l'auteur (contrôle à la validation).
- Manquées : 20261203-1029-faux-positifs-des-titres (sens `cas`, 17 candidats) et 20261204-2050-archi-usecase-lier-plan
  (sens `cas`, use-case).
- Durée : 1,7 à 2,8 min pour 17 à 24 candidats sur cette machine (modèle en partie hors VRAM, `size_vram` 2,3 Go sur
  3,5 Go) ; trop lent pour un appel synchrone, acceptable pour un avis en tâche de fond (AF-133).
