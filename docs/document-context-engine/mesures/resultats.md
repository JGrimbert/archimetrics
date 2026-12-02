# Résultats de la mesure initiale (AM-12) — configuration A

Mesures prises **après** le commit de `corpus.md` (`2eb9c97`). Protocole et limites : `../mesure-initiale.md`.

Deux familles de chiffres, jamais additionnées :
- **réels** : lus dans l'usage que l'API renvoie, consigné dans la transcription Claude Code (`message.usage`) ou dans
  le run `archi.run/1` (`jetons`), ou dans le lancement d'ArchiForge (`mesures`) ;
- **estimés** : `ceil(caractères / 4)`, la règle d'ArchiMetrics (`src/contexte/model.mjs:12`) et d'AF-86
  (`archiforge:src/sources/contexte.js:65-66`), ou le champ `jetons` rendu par `archimetrics contexte`.

Abréviations des sources : **T** = transcription `~/.claude/projects/C--Users-33688-AppData-Local-Temp-archiforge-bacs-<bac>/<session>.jsonl` ;
**R** = `archi:runs/<run>.json` ; **L** = `archiforge:.archiforge/lancements/<lancement>.json` ; **P** = prompt
initial extrait de T (premier message `user`) par `mesure.mjs` (annexe du rapport).

## 1. Documents effectivement fournis au départ

| Mission | Consignes | Fiche | Extraits AF-86 | Paquet `archimetrics contexte` | Source |
|---|---|---|---|---|---|
| M1 AM-8 | oui (sans seuils) | oui | — (AF-86 n'existait pas) | — (AF-12 n'existait pas : `contexte` absent de L) | [CONSTAT P, L `AM-8-20261127-070839`] |
| M2 AM-9 | oui | oui | 2 extraits + 4 tailles de fichiers | **non : échec** « ni fichier ni symbole exporté : README.md » | [CONSTAT P, L `AM-9-20261202-125351`] |
| M3 AM-11 | oui | oui | état Git seul (« aucun » fichier du périmètre) | **non : échec** « … docs/document-context-engine/cadrage.md » | [CONSTAT P, L `AM-11-20261202-225942`] |
| M4 AF-94 | oui | oui | 4 extraits + 8 tailles de fichiers | **non : échec** « … docs/cockpit.md » | [CONSTAT P, L `AF-94-20261202-220602`] |

[CONSTAT `archiforge:src/sources/contexte.js` (`ciblesDuPerimetre`, `argumentsContexte`)] toutes les entrées sans
joker du périmètre deviennent des cibles ; [CONSTAT, essai `contexte src/config.mjs README.md` sur `edb6b7d` : code 2]
`archimetrics contexte` refuse une cible qui n'est pas un fichier de code ou un symbole exporté. [INTERPRÉTATION] Dès
qu'un périmètre contient un `.md` (toujours le cas : `docs/<id>-criteres.md` y figure), le paquet n'est jamais joint.
**La configuration A réelle se réduit donc à consignes + fiche + extraits AF-86.**

## 2. Jetons du prompt initial (estimés, P)

| Mission | Prompt (car.) | Prompt (est.) | Consignes (est.) | Fiche (est.) | Extraits (est.) |
|---|---|---|---|---|---|
| M1 AM-8 | 7 110 | 1 778 | 632 | 1 146 | — |
| M2 AM-9 | 9 407 | 2 352 | 870 | 871 | 611 |
| M3 AM-11 | 7 759 | 1 940 | 1 031 | 857 | 53 |
| M4 AF-94 | 15 607 | 3 902 | 1 031 | 1 500 | 1 372 |

Sections découpées sur les titres « Session lancée », « Fiche du lot », « Extraits cités » [CONSTAT
`archiforge:src/sources/agent.js:307`].

## 3. Jetons réels du premier tour (T, premier message `assistant`)

| Mission | `input_tokens` | `cache_creation_input_tokens` | `cache_read_input_tokens` | Total d'entrée du 1er tour |
|---|---|---|---|---|
| M1 AM-8 | 2 | 14 558 | 14 898 | 29 458 |
| M2 AM-9 | 2 | 15 733 | 14 899 | 30 634 |
| M3 AM-11 | 2 | 15 085 | 15 070 | 30 157 |
| M4 AF-94 | 2 | 20 795 | 16 939 | 37 736 |

- [CONSTAT] le total réel du 1er tour vaut 29 à 38 k jetons ; le prompt d'ArchiForge (estimé) en représente 6,0 %
  (M1), 7,7 % (M2), 6,4 % (M3) et 10,3 % (M4).
- [INTERPRÉTATION] le reste est l'amorce de Claude Code : système, définitions d'outils, `CLAUDE.md` chargés, mémoire.
  La part lue en cache (~15–17 k) serait le préfixe commun à toutes les sessions ; la part créée (~15–21 k) inclut le
  prompt et ce qui dépend du dépôt. [À VÉRIFIER] la ventilation exacte n'est pas exposée par l'API.

## 4. Jetons réels de la session entière

| Mission | Appels API (T) | Entrée non cachée | Écriture de cache | Lecture de cache | Sortie | Je (`archi conso`) | Coût (L) |
|---|---|---|---|---|---|---|---|
| M1 AM-8 | 55 | 110 | 132 232 | 5 456 186 | 61 842 | 1 020 228,6 | — |
| M2 AM-9 | 24 | 48 | 50 079 | 1 267 134 | 14 889 | 263 805,15 | 0,95 $ |
| M3 AM-11 | 41 | 90 | 127 646 | 3 884 296 | 32 832 | 712 237,1 | 2,25 + 2,45 + 2,59 $ (3 lancements, cumulés ?) |
| M4 AF-94 | 79 | 164 | 155 864 | 9 158 574 | 58 431 | 1 403 006,4 | 4,25 $ |

- [CONSTAT] recoupement : `R.jetons.entree` = entrée non cachée + écriture de cache (ex. M3 : 90 + 127 646 = 127 736,
  `archi:runs/archimetrics-AM-11-20261202-2359.json`) ; `R.jetons.cache_lecture` = lecture de cache (identique pour les
  quatre) ; `R.jetons.sortie` = sortie. Les Je d'`archi conso --depuis 2026-11-27 --json` (archi `afe6de2`) se
  retrouvent au centième avec les poids `archi:scripts/conso.mjs` (1 ; 1,25 ; 0,1 ; 5).
- [CONSTAT, T des sous-agents `…AM-11-20261202-225938/8b514e06-…/subagents/agent-*.jsonl`] M3 a lancé deux sous-agents
  (`chercheur`) : 66 + 193 819 en entrée et écriture de cache, 1 908 087 en lecture, 56 963 en sortie. **Ils ne sont
  comptés ni dans R ni dans `archi conso`**, qui ne lit que le premier niveau (`archi:scripts/conso.mjs:7`).
- [CONSTAT L] le coût de M3 est donné par lancement (2,25 ; 2,45 ; 2,59 $), chaque valeur supérieure à la précédente
  alors que les jetons du lancement sont faibles : [HYPOTHÈSE] valeur cumulée de la session reprise. [À VÉRIFIER].
- [INTERPRÉTATION] le prompt initial pèse peu dans le total : relu à chaque appel, il représente au plus
  prompt × appels, soit ≈ 3,4 % des lectures de cache de M4 (3 902 × 79 ≈ 308 k sur 9,16 M) et ≈ 4,5 % pour M2 (2 352 × 24 ≈ 56 k sur 1,27 M).
  L'essentiel du volume vient de ce que la session lit et produit ensuite.

## 5. Ce que la session a lu elle-même (T, appels `Read`)

| Mission | Appels d'outils | Fichiers lus par `Read` | Recouvrement avec le paquet estimé (§ 6) |
|---|---|---|---|
| M1 AM-8 | Bash 42, Edit 10, Read 7, Write 6 | `src/analyze/script.mjs` + 3 fichiers créés par le lot | la cible lue est dans le paquet |
| M2 AM-9 | Bash 17, Edit 9, Read 3, Write 2 | `src/metrics/organisation.mjs`, `src/config.mjs`, `src/metrics/index.mjs` | **les 3 lus = les 3 cibles du paquet** |
| M3 AM-11 | Bash 27, PowerShell 6, Read 4, Agent 2, Write 2 | `archi/lots/AM-10.md`, `README.md`, `chantiers/evolution/{roadmap,state}.md` | aucun paquet possible (cibles `.md`) |
| M4 AF-94 | Bash 63, Edit 22, Read 11, Write 7, Grep 2 | `etat.js`, `VueLot.vue`, `lot.js`, `GestesEntete.vue`, `docs/cockpit.md`, 1 test, 1 script temporaire | 4 des 5 sources lues sont des cibles du paquet |

[INTERPRÉTATION] Une partie des lectures passe par `Bash` (`sed`, `grep`, `cat`) et n'est pas comptée ici.

## 6. Paquet `archimetrics contexte` estimé (configuration A′ : ce qu'AF-12 aurait joint sans l'échec)

Calculé avec ArchiMetrics `fbf1839`, sur les sources extraites par `git archive` au commit de base du lot, cibles
de code du périmètre seules, `--budget 12000 --json` (paramètres d'AF-12, `archiforge:src/sources/contexte.js:11-13`).

| Mission | Base | Cibles | `jetons` rendus (cibles / voisins / tests / total) | JSON (car.) | JSON (est.) | Budget tenu |
|---|---|---|---|---|---|---|
| M1 AM-8 | `a97a48a` | `src/analyze/script.mjs`, `src/graph.mjs`, `bin/archimetrics.mjs` | 6 741 / 936 / 12 / 7 689 | 37 422 | 9 356 | oui (12 voisins) |
| M2 AM-9 | `edb6b7d` | `src/config.mjs`, `src/metrics/organisation.mjs`, `src/metrics/index.mjs` | 3 656 / 2 063 / 18 / 5 737 | 32 351 | 8 088 | oui (18 voisins) |
| M3 AM-11 | — | aucune cible de code | — | — | — | — |
| M4 AF-94 | archiforge `d42d657` | 7 fichiers (`etat.js`, `disposition.js`, 3 `.vue`, `lot.js`, `colonne.js`) | 24 748 / 0 / 357 / 25 105 | 111 521 | 27 881 | **non** : 65 voisins retirés, dont `src/cockpit/gestes.js` ; JSON > 60 000 car. → tronqué par ArchiForge |

[CONSTAT] le JSON joint coûte 11 à 41 % de plus que le `total` annoncé par `contexte` (balises, champs, échappements).

## 7. Informations critiques (grille de `corpus.md`)

P = présente · p = partielle (désignée par chemin ou identifiant, contenu absent) · ✗ = manquante. Colonne A : prompt
réel ; colonne A′ : prompt réel + paquet estimé du § 6.

### M1 AM-8
| Info | A | A′ | Preuve dans P |
|---|---|---|---|
| I1 graphe résout les imports | P | P | fiche, `src/graph.mjs:1-2` |
| I2 `analyzeScript` sans signatures | P | P | fiche, `src/analyze/script.mjs:4,238` |
| I3 répartition par `cmd` | P | P | fiche, `bin/archimetrics.mjs:40-41` |
| I4 contrats JSON et leur règle | p | p | « documentée dans `README.md` » ; README hors paquet (non-code) |
| I5 interdits | P | P | frontmatter `interdit` |
| I6 seuils ArchiMetrics | ✗ | ✗ | aucun seuil dans les consignes de l'époque |
| I7 lieu de la mesure | P | P | critère « consignée dans `chantiers/evolution/state.md` » |
Critère de réussite : **non tenu** en A (I6 manquante, aucun contenu de code) ; **non tenu** en A′ (I6 seule manque).

### M2 AM-9
| Info | A | A′ | Preuve |
|---|---|---|---|
| I1 limites et défauts | P | P | extrait `src/config.mjs:39-43` |
| I2 forme d'une violation | P | P | extrait `src/metrics/organisation.mjs:55-77` |
| I3 chemin baseline / diff | p | p | fiche « chemin commun (check, baseline, diff) », sans fichier ; [À VÉRIFIER] voisin dans A′ |
| I4 défaut `null`, interdit | P | P | fiche, frontmatter |
| I5 2 048 / 6 144, doc des limites | P | P | fiche |
| I6 test à imiter | ✗ | p | A′ : `test/metrics.test.mjs` listé |
Critère : **non tenu** en A (I6) ; **tenu** en A′.

### M3 AM-11
| Info | A | A′ | Preuve |
|---|---|---|---|
| I1 issue #5 et cadre #2 | p | p | numéros cités, texte absent |
| I2 assembleurs existants | ✗ | ✗ | « AF-86 » n'apparaît que dans le titre des extraits |
| I3 persistances | ✗ | ✗ | « persistance » nommée, sans lieu |
| I4 portes LLM, D-007 | ✗ | ✗ | « modèles locaux et LLM » nommés, sans lieu |
| I5 statuts AM-5/8/9 | p | p | identifiants cités |
| I6 onglets du cockpit | ✗ | ✗ | « onglet Documents (#9) » sans lieu |
| I7 D-034, D-007 | ✗ | ✗ | absentes |
Critère : **non tenu** (I2 à I4, I6, I7 manquantes). A′ = A (aucune cible de code).

### M4 AF-94
| Info | A | A′ | Preuve |
|---|---|---|---|
| I1 chaîne de `.filter` | P | P | extrait `etat.js:169-196` |
| I2 geste bloqué `commande: null` + `raison` | P | P | fiche ; extrait `197-212` (s'arrête au `catch`) |
| I3 catalogue `gestes.js` | p | p | fiche (« 33 entrées ») ; A′ : retiré par le budget |
| I4 `v.autres` et `lot.js` | p | P | fiche ; A′ : `VueLot.vue` et `lot.js` en entier (si non tronqués) |
| I5 tests `ui/` et cockpit | p | p | périmètre `ui/**/*.test.js`, « [À VÉRIFIER] » ; A′ : tests listés |
| I6 interdit sur les conditions | P | P | frontmatter |
| I7 cas SC-1 | P | P | fiche, critère 3 |
| I8 15 fichiers par dossier, seuils | p | p | seuils oui, « 15 fichiers » non |
Critère : **tenu** en A, avec réserve (contenu `etat.js` 169-212, pas 160-215) ; A′ : tenu, mais le paquet est
tronqué et perd `gestes.js`.

## 8. Synthèse par mission

| Mission | Prompt A (est.) | 1er tour (réel) | Session, entrée + cache (réel) | Critère A | Critère A′ | Paquet A′ (est., JSON) |
|---|---|---|---|---|---|---|
| M1 AM-8 | 1 778 | 29 458 | 5 588 528 | non | non | 9 356 |
| M2 AM-9 | 2 352 | 30 634 | 1 317 261 | non | oui | 8 088 |
| M3 AM-11 | 1 940 | 30 157 | 4 012 032 (+ 2 101 972 sous-agents) | non | non | — |
| M4 AF-94 | 3 902 | 37 736 | 9 314 602 | oui (réserve) | oui (tronqué) | 27 881 → ≤ 15 000 |
