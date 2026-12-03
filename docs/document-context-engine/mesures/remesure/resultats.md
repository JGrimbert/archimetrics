# Résultats de la remesure (AM-21) — B, A + B, B + A′ et périmètre des idées

Mesures prises **après** le commit du protocole (`protocole.md`, commit `1d503e8`). Rapport : `../../remesure.md`.
Manifestes (sortie `--json` entière : `{ requete, fiche, references_introuvables, pack }`), textes assemblés et JSON
de `contexte` : `manifestes/<M>-<B|BA>-<T>.{json,txt}`, `manifestes/<M>-contexte-<T>.json` (BA = B + A′). Scripts :
`annexe-scripts.md`. Jetons **estimés** (`caractères/4`). Outil : ArchiMetrics `793e6d3`.

## 1. Sources

États du protocole § 1, tous atteints. Dépôts liés de M3 (dernier commit ≤ 2026-12-02T23:59:37+01:00) :
ArchiForge `665c06c`, ArchiRouteur `6abb018`. **Écart** [CONSTAT] : `contexte` a échoué depuis le bac (pas de
`node_modules`) et a été relancé depuis `C:/jgr/archimetrics` au même commit `793e6d3` (champ `depuis` du bilan),
comme au § 2.2 d'AM-17.

Requêtes effectives (champ `requete`, `manifestes/<M>-B-4000.json`) [CONSTAT] : chantier + premier paragraphe de
l'objectif + chemins du périmètre (sans `**`). M1 : `evolution **Paquet de contexte de code et `CLAUDE.md` générés,
sans LLM** (…) src/contexte src/analyze/script.mjs src/graph.mjs bin/archimetrics.mjs test README.md
chantiers/evolution docs/AM-8-criteres.md` ; M2 à M4 : idem, lisibles dans les manifestes.

## 2. Paquets mesurés

| Mission | Config. | T | Paquet estimé (limite) | Inclus : expl. / réf. fiche / recherche | Exclus par motif | Dép. | A′ (JSON est.) | Total |
|---|---|---|---|---|---|---|---|---|
| M1 | B | 4 000 | 3 920 (4 000) | 6 / 8 / 3 | budget 17, doublon 38, score 1 065 | 0 | — | 3 920 |
| M1 | B | 8 000 | 7 992 (8 000) | 6 / 8 / 11 | budget 9, doublon 38, score 1 065 | 0 | — | 7 992 |
| M1 | B+A′ | 4 000 | 3 163 (3 170) | 6 / 6 / 1 | budget 21 | 0 | 830 | 3 993 |
| M1 | B+A′ | 8 000 | 7 105 (7 170) | 6 / 8 / 10 | budget 10 | 0 | 830 | 7 935 |
| M2 | B | 4 000 | 3 959 (4 000) | 6 / 5 / 3 | budget 17, doublon 107, score 1 665 | 0 | — | 3 959 |
| M2 | B | 8 000 | 7 899 (8 000) | 6 / 5 / 14 | budget 6, doublon 107, score 1 665 | 0 | — | 7 899 |
| M2 | B+A′ | 4 000 | 1 679 (1 681) | 6 / 2 / 0 | budget 23 | 0 | 2 319 | 3 998 |
| M2 | B+A′ | 8 000 | 3 096 (3 100) | 6 / 4 / 1 | budget 20 | 0 | 4 900 | 7 996 |
| M3 | B | 4 000 | 3 976 (4 000) | 6 / 3 / 8 | budget 12, doublon 169, score 3 615 | 0 | — | 3 976 |
| M3 | B | 8 000 | 7 996 (8 000) | 6 / 3 / 16 | budget 4, doublon 169, score 3 615 | 0 | — | 7 996 |
| M3 | B+A′ | — | = B (aucune cible) | | | | | |
| M4 | B | 4 000 | 3 861 (4 000) | 6 / 5 / 0 | budget 22, doublon 255, score 4 974 | 0 | — | 3 861 |
| M4 | B | 8 000 | 7 908 (8 000) | 6 / 7 / 8 | budget 12, doublon 255, score 4 974 | 0 | — | 7 908 |
| M4 | B+A′ | 4 000 | 1 494 (0) | 6 / 0 / 0 | budget 27 | 6 | 4 184 | **5 678** |
| M4 | B+A′ | 8 000 | 1 690 (1 786) | 6 / 1 / 0 | budget 26 | 0 | 6 214 | 7 904 |

[CONSTAT `manifestes/*-contexte-*.json`, `coupe.cibles`] `contexte` coupe désormais ses cibles (AM-19) : M1 en
signatures (321 jetons comptés par l'outil), M2 à 2 000 réduit `organisation.mjs` et `index.mjs` en signatures et
garde `config.mjs` entier, M4 réduit `etat.js` en signatures aux deux budgets. Le JSON joint coûte toutefois plus
que la part T/2 (M4 : 4 184 pour 2 000, 6 214 pour 4 000), l'outil ne comptant que les textes (`jetons.total`
1 991 / 3 983) : seul M4 à 4 000 dépasse T.

Références de la fiche introuvables (signalées, sans effet sur le code de sortie) [CONSTAT champ
`references_introuvables`] : M1 `CLAUDE.md`, `test/` ; M2 `CLAUDE.md`, `archimetrics.config.json`,
`docs/AM-9-criteres.md` ; M3 `docs/document-context-engine/cadrage.md`, `AM-5`, `docs/AM-11-criteres.md` ; M4
`ui/src/composants/VueLot.vue:148-150`, `v.autres`, `ui/`, `docs/AF-94-criteres.md`, `archiforge.fin/1`.

## 3. Rejouabilité

[CONSTAT] `node mesure.mjs -bis M2 M3` sur des copies `-bis` fraîches aux mêmes commits :
- **M2, 4 000 et 8 000 : manifestes identiques octet pour octet** (`cmp` sans écart) ;
- **M3, 4 000 et 8 000 : différents**, au seul `project_id` d'ArchiRouteur près : `git:M3-archirouteur:…` contre
  `git:M3-archirouteur-bis:…` (ligne 524 / 506) ; identiques une fois ce nom remplacé. ArchiRouteur n'a pas de
  `package.json` : son `project_id` est le **nom du dossier** de la copie (`paquet.md`, § Entrées). Le paquet est
  rejouable à chemin égal, pas d'un dossier à l'autre, pour un dépôt lié sans `package.json`.

## 4. Informations critiques (grille de `../corpus.md`, inchangée)

P / p / ✗. A : `../resultats.md` § 7 (AM-12), recopié par `../comparee/resultats.md` § 3. B : consignes de A + texte
assemblé. B+A′ : + JSON de `contexte`. A + B : meilleur statut de A et de B 8 000. Relevé : `releve.mjs`, puis lecture.

### M1 AM-8
| Info | A | B 4k | B 8k | B+A′ 4k | B+A′ 8k | A+B | Preuve |
|---|---|---|---|---|---|---|---|
| I1 graphe | P | P | P | P | P | P | fiche ; `src/graph.mjs:1-4` (réf. fiche) |
| I2 `analyzeScript` | P | P | P | P | P | P | fiche ; 8k : `script.mjs:231-351` (recherche) |
| I3 `cmd` | P | P | P | P | P | P | `bin/archimetrics.mjs:33-41` (réf. fiche) |
| I4 contrats JSON | p | p | p | p | p | p | `README.md:1-19` (en-tête seul) ; 8k : roadmap « AM-1 · Contrat `metrics.json` » |
| I5 interdits | P | P | P | P | P | P | frontmatter |
| I6 seuils | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | `src/config.mjs` au rang 174 |
| I7 lieu de la mesure | P | P | P | P | P | P | fiche, `state.md:1-6` |
Critère : non partout (I6). B+A′ apporte les signatures de `script.mjs` et `graph.mjs` (exigence de contenu tenue).

### M2 AM-9
| Info | A | B 4k | B 8k | B+A′ 4k | B+A′ 8k | A+B | Preuve |
|---|---|---|---|---|---|---|---|
| I1 limites et défauts | P | **P** | **P** | P | P | P | `src/config.mjs:10-49` (§ DEFAULTS, réf. fiche `src/config.mjs:39-43`) ; 4k BA : A′ (`config.mjs` entier) |
| I2 forme d'une violation | P | P | P | P | P | P | `organisation.mjs:36-92` (réf. fiche `:55-77`) |
| I3 chemin baseline / diff | p | p | p | p | p | p | fiche ; `src/diff.mjs` rang 86, `src/baseline.mjs` rang 1 015 |
| I4 défaut `null`, interdit | P | P | P | P | P | P | fiche |
| I5 2 048 / 6 144 | P | P | P | P | P | P | fiche, D-121 |
| I6 test à imiter | ✗ | ✗ | ✗ | p | p | ✗ | `test/metrics.test.mjs` rang 32 (`score`) ; A′ le liste |
Critère : A non · B non (I6) · **B+A′ oui aux deux budgets, dans le budget** (3 998 ; 7 996) · A+B non.

### M3 AM-11
| Info | A | B 4k | B 8k | A+B | Preuve |
|---|---|---|---|---|---|
| I1 issue #5, cadre #2 | p | p | p | p | fiche + fiche-cadre AM-10 ; texte des issues absent |
| I2 assembleurs existants | ✗ | ✗ | p | p | 8k : `src/review/context.mjs:59-84` (`measuredContext`), README ; `archiforge:src/sources/contexte.js` rang 1 201 |
| I3 persistances | ✗ | ✗ | ✗ | ✗ | `archiforge:src/base/schema.js` : aucun résultat |
| I4 portes LLM, D-007 | ✗ | ✗ | ✗ | ✗ | `src/llm/provider.mjs` rang 1 496 ; D-007 aucun résultat ; 8k : `claude -p` cité par ArchiRouteur `R-0-criteres.md`, pas comme porte d'ArchiForge [À VÉRIFIER] |
| I5 statuts AM-5/8/9 | p | p | p | p | en-têtes AM-8, AM-9 (`statut: validé`, réf. fiche) ; AM-5 introuvable ; `state.md` sans statut |
| I6 onglets du cockpit | ✗ | ✗ | ✗ | ✗ | `archiforge:ui/src/…` au mieux rang 47 |
| I7 D-034, D-007 | ✗ | ✗ | ✗ | ✗ | D-034 rang 1 092 ; D-007 aucun résultat |
Critère : non partout. Dépôts liés : un seul passage inclus (ArchiRouteur `docs/R-0-criteres.md`, 8k), aucun d'ArchiForge.

### M4 AF-94
| Info | A | B 4k | B 8k | B+A′ 4k | B+A′ 8k | A+B | Preuve |
|---|---|---|---|---|---|---|---|
| I1 chaîne de `.filter` | P | **P** | **P** | p | p | P | `src/cockpit/etat.js:148-227` (réf. fiche `:169-196`) ; A′ : signatures seules |
| I2 geste bloqué | P | P | P | P | P | P | fiche ; `etat.js:188-227` |
| I3 catalogue `gestes.js` | p | p | p | p | p | p | `gestes.js:1-20` (en-tête, réf. fiche sans lignes) |
| I4 `v.autres`, `lot.js` | p | p | p | p | p | p | fiche ; `VueLot.vue:148-150` introuvable ; 8k : `lot.js:1-14` |
| I5 tests | p | p | p | p | p | p | fiche ; 8k : `test/cockpit-gestes-entete-af74.test.js:12-51` ; A′ liste les tests |
| I6 interdit | P | P | P | P | P | P | frontmatter |
| I7 SC-1 | P | P | P | P | P | P | fiche ; en-tête SC-1 (réf. fiche) |
| I8 15 fichiers, seuils | p | p | p | p | p | p | seuils des consignes ; fiche AF-74 exclue `budget` à 8k |
Critère : A oui · **B oui aux deux budgets** (`etat.js` 160-215 présent) · B+A′ non (`etat.js` en signatures) · A+B oui.

## 5. Synthèse (P / p / ✗ ; critère ; total de jetons)

| Mission | A | B 4k | B 8k | B+A′ 4k | B+A′ 8k | A + B |
|---|---|---|---|---|---|---|
| M1 | 5/1/1 non · 1 778 | 5/1/1 non · 3 920 | 5/1/1 non · 7 992 | 5/1/1 non · 3 993 | 5/1/1 non · 7 935 | 5/1/1 non · 9 770 |
| M2 | 4/1/1 non · 2 352 | 4/1/1 non · 3 959 | 4/1/1 non · 7 899 | 4/2/0 **oui** · 3 998 | 4/2/0 **oui** · 7 996 | 4/1/1 non · 10 251 |
| M3 | 0/2/5 non · 1 940 | 0/2/5 non · 3 976 | 0/3/4 non · 7 996 | = B | = B | 0/3/4 non · 9 936 |
| M4 | 4/4/0 oui · 3 902 | 4/4/0 **oui** · 3 861 | 4/4/0 **oui** · 7 908 | 4/4/0 non · 5 678 | 4/4/0 non · 7 904 | 4/4/0 oui · 11 810 |
| Critères | 1/4 | 1/4 | 1/4 | 1/4 (M2) | 1/4 (M2) | 1/4 |

Jetons de A : prompt d'AM-12 (`../resultats.md` § 2). B et B+A′ s'ajoutent aux consignes de A (non comptées dans T).

**Condition « B au moins A »** (protocole § 6) [CONSTAT tableaux § 4] :

| Mission | B 4k | B 8k | B+A′ 4k | B+A′ 8k |
|---|---|---|---|---|
| M1 | tenue (égal partout) | tenue | tenue | tenue |
| M2 | tenue (I1 P = A) | tenue | tenue (I6 mieux) | tenue (I6 mieux) |
| M3 | tenue (égal) | tenue (I2 mieux) | = B | = B |
| M4 | tenue (critère tenu) | tenue | **non** (I1 p < P ; critère perdu) | **non** |

## 6. Suivi des 17 manques de B chez AM-17 (`../../mesure-comparee.md` § 4)

| Info | AM-17 (4k/8k) | AM-21 (4k/8k) | Levé ? | Cause (levée ou restante) |
|---|---|---|---|---|
| M1 I4 | p/p | p/p | non | **classement / référence en-tête** : `README.md` du périmètre n'entre que par son en-tête (1-19) ; la section des contrats ne répond pas à la requête |
| M1 I6 | ✗/✗ | ✗/✗ | non | **classement** : `src/config.mjs` est maintenant inventorié (rang 174) mais hors périmètre et loin dans la recherche |
| M2 I1 | p/p | **P/P** | **oui** | **inventaire du code + référence de la fiche** (`src/config.mjs:39-43` → passage `10-49`) |
| M2 I3 | p/p | p/p | non | **classement** : `src/diff.mjs` rang 86, `src/baseline.mjs` rang 1 015 (hors `--max`) |
| M2 I6 | ✗/✗ | ✗/✗ | non | **exclusion `score`** : `test/metrics.test.mjs` rang 32 > 20 ; `test/**` du périmètre n'est pas une référence (contient `*`) |
| M3 I1 | p/p | p/p | non | **inventaire (autre source)** : issues GitHub hors inventaire et hors réseau |
| M3 I2 | ✗/p | ✗/p | non | **classement** : ArchiForge passé par `--depot` mais `src/sources/contexte.js` rang 1 201 ; archi `scripts/context.mjs` non inventorié (**inventaire** : `--archi` ne lit que fiches et décisions) |
| M3 I3 | ✗/✗ | ✗/✗ | non | **portée lexicale** : `src/base/schema.js` d'ArchiForge sans aucun résultat pour la requête |
| M3 I4 | ✗/✗ | ✗/✗ | non | **classement** (`src/llm/provider.mjs` rang 1 496) et **portée lexicale** (D-007 aucun résultat) |
| M3 I5 | p/p | p/p | non (mieux) | **référence de la fiche** : statuts AM-8, AM-9 désormais lisibles (en-têtes) ; reste **inventaire** (AM-5 sans fiche) |
| M3 I6 | ✗/✗ | ✗/✗ | non | **classement** : premiers passages `archiforge:ui/src/` aux rangs 47 et 131 |
| M3 I7 | ✗/✗ | ✗/✗ | non | **classement** (D-034 rang 1 092) et **portée lexicale** (D-007) |
| M4 I1 | p/p | **P/P** | **oui** | **inventaire du code + référence de la fiche** (`src/cockpit/etat.js:169-196` → passages 148-227) |
| M4 I3 | p/p | p/p | non | **référence en-tête** : `src/cockpit/gestes.js` cité sans lignes → en-tête 1-20 (imports) ; le catalogue est plus loin |
| M4 I4 | p/p | p/p | non | **inventaire (découpage)** : `VueLot.vue:148-150` ne recoupe aucun passage (référence introuvable) ; `lot.js` rang 87 |
| M4 I5 | p/p | p/p | non | **classement** : un test du cockpit à 8k, aucun test `ui/` |
| M4 I8 | p/P | p/p | non (recul à 8k) | **exclusion `budget`** : fiche AF-74 (778 jetons) exclue à 8k ; les références de la fiche passent avant |

Décompte : **2 levés sur 17** (M2 I1, M4 I1), tous deux par l'inventaire du code joint aux références `fichier:lignes`
de la fiche ; 1 amélioré sans changer de case (M3 I5) ; 1 recul (M4 I8 à 8k, P → p). Causes des 15 restants
(principale) : classement 8 (M1 I4, M1 I6, M2 I3, M3 I2, M3 I4, M3 I6, M3 I7, M4 I5), exclusion `score` 1 (M2 I6),
exclusion `budget` 1 (M4 I8), inventaire 3 (M3 I1, M3 I5, M4 I4), portée lexicale 1 (M3 I3), référence en-tête 1
(M4 I3). Aucune cause « dépôt lié » ni « bonus de projet » ni « remplissage continu » n'a levé de manque.

## 7. Périmètre proposé des idées (protocole § 8)

Copies au dernier commit de la branche principale antérieur à la date de l'idée (`idees.json`). Vérité : fichiers
des commits du run, sans `docs/<lot>-criteres.md`. AF-29 : entrées concrètes (hors `test/**`) ; `chercher` : 15
premiers fichiers distincts d'un dépôt.

| Idée (lot) | ArchiForge @ | Vérité | AF-29 : vrais / proposés | `test/**` couvre | `chercher` : vrais / 15 | Faux pos. `chercher` | 1ᵉʳ dépôt `chercher` |
|---|---|---|---|---|---|---|---|
| AF-46 | `fcb9fd5` | 6 | 0 / 0 | 2 | 2 (`docs/cockpit.md`, `ui/src/logique/colonne.js`) | 13 (dont 1 autre dépôt) | archiforge ✓ |
| AF-49 | `f49e828` | 9 | **4 / 7** (`docs/cockpit-lot.md`, `VueLot.vue`, `grille-lot.js`, `style.css`) | 3 | 1 (`docs/cockpit-lot.md`) | 14 | archiforge ✓ |
| AF-80 | `8dc85c5` | 1 | 0 / 0 | 0 | 0 | 15 | archiforge ✓ |
| AF-72 | `09ef17b` | 5 | 0 / 0 | 2 | 1 (`ui/src/logique/cartes.js`) | 14 | archiforge ✓ |
| AF-75 | `7e2ef67` | 10 | 0 / 0 | 5 | 1 (`test/cockpit-mesures.test.js`) | 14 | archiforge ✓ |
| AF-74 | `58177e5` | 6 | 0 / 0 | 2 | 0 | 15 | archiforge ✓ |
| **Total** | | **37** | **4 / 7** | 14 | **5 / 90** | 85 | 6/6 |

[CONSTAT `idees.json`, champ `af29.notes`] AF-29 ne propose aucun fichier concret pour 5 idées sur 6 : « aucun terme
relevé » (AF-72, AF-75, AF-74 : textes en prose sans accents graves ni identifiants), terme écarté comme trop général
(AF-46 : « git », 104 fichiers), termes sans fichier (AF-80). Quand il a des termes (AF-49), sa précision est bonne
(4/7). [CONSTAT] `chercher` désigne toujours le bon dépôt, mais ses 15 fichiers sont surtout des fixtures
(`test/fixtures/archi/lots/*.md`), des copies de critères d'autres lots (`docs/AF-*-criteres.md`) et des modules
voisins par le vocabulaire (`src/cockpit/idees.js` pour toute idée qui parle d'« idée ») : 5 vrais sur 90.
