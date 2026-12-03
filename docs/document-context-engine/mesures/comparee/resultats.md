# Résultats de la mesure comparée (AM-17) — configurations B et B+A′

Mesures prises **après** le commit du protocole (`protocole.md`, commit `60cbd1a`). Rapport : `../../mesure-comparee.md`.
Manifestes, textes assemblés et JSON de `contexte` : `manifestes/<M>-<B|BA>-<T>.{json,txt}`, `manifestes/<M>-contexte-<T>.json`
(BA = B+A′). Scripts : `annexe-scripts.md`. Tous les jetons sont **estimés** (`caractères/4`).

## 1. Paquets mesurés

| Mission | Config. | T | Paquet estimé (limite) | Inclus (dont fiche) | Exclus par motif | Dépassements | A′ (JSON est.) | Total |
|---|---|---|---|---|---|---|---|---|
| M1 AM-8 | B | 4 000 | 3 613 (4 000) | 14 (6) | budget 12, score 37, doublon 1 | 0 | — | 3 613 |
| M1 AM-8 | B | 8 000 | 7 892 (8 000) | 23 (6) | budget 3, score 37, doublon 1 | 0 | — | 7 892 |
| M1 AM-8 | B+A′ | 4 000 | 1 141 (0) | 6 (6) | budget 20, score 37, doublon 1 | 6 | 7 323 | **8 464** |
| M1 AM-8 | B+A′ | 8 000 | 1 141 (677) | 6 (6) | budget 20, score 37, doublon 1 | 4 | 7 323 | **8 464** |
| M2 AM-9 | B | 4 000 | 3 884 (4 000) | 13 (6) | budget 13, score 871, doublon 9 | 0 | — | 3 884 |
| M2 AM-9 | B | 8 000 | 7 761 (8 000) | 22 (6) | budget 4, score 871, doublon 9 | 0 | — | 7 761 |
| M2 AM-9 | B+A′ | 4 000 | 866 (0) | 6 (6) | budget 20, score 871, doublon 9 | 6 | 4 316 | **5 182** |
| M2 AM-9 | B+A′ | 8 000 | 2 575 (3 105) | 10 (6) | budget 16, score 871, doublon 9 | 0 | 4 895 | 7 470 |
| M3 AM-11 | B | 4 000 | 3 776 (4 000) | 16 (6) | budget 10, score 525, doublon 5 | 0 | — | 3 776 |
| M3 AM-11 | B | 8 000 | 7 482 (8 000) | 23 (6) | budget 3, score 525, doublon 5 | 0 | — | 7 482 |
| M3 AM-11 | B+A′ | — | = B (aucune cible de code) | | | | — | |
| M4 AF-94 | B | 4 000 | 3 646 (4 000) | 10 (6) | budget 16, score 1 406, doublon 131 | 0 | — | 3 646 |
| M4 AF-94 | B | 8 000 | 7 710 (8 000) | 20 (6) | budget 6, score 1 406, doublon 131 | 0 | — | 7 710 |
| M4 AF-94 | B+A′ | 4 000 | 1 494 (0) | 6 (6) | budget 20, score 1 406, doublon 131 | 6 | 27 598 | **29 092** |
| M4 AF-94 | B+A′ | 8 000 | 1 494 (0) | 6 (6) | budget 20, score 1 406, doublon 131 | 6 | 27 598 | **29 092** |

[CONSTAT manifestes] la fiche, sélection explicite, pèse 1 141 / 866 / 851 / 1 494 jetons (M1 à M4) ; aucun
dépassement en B. [CONSTAT `manifestes/*-contexte-*.json`, champs `jetons`, `coupe`] A′ ne tient jamais sa part T/2 :
les cibles sont gardées entières (6 741 / 3 656 / 24 748 jetons de cibles pour M1 / M2 / M4) et seuls les voisins
sont retirés (M4 : `src/cockpit/gestes.js` parmi eux). En gras : total au-delà de T.

Passages inclus au-delà de la fiche (B, 8 000) [CONSTAT `manifestes/<M>-B-8000.json`] :
- **M1** : `chantiers/evolution/state.md` (11 passages), `roadmap.md`, en-têtes des fiches AM-2, AM-3, AM-4 ;
- **M2** : D-121, D-101, D-068, fiches SC-1 (scribe), AF-88, AF-67, AF-86, F-29, AM-8, README (2 sections) ;
- **M3** : fiche-cadre AM-10, D-072, D-075, D-057, D-016, D-013, README (6 sections), `state.md` § Audit ;
- **M4** : `docs/cockpit.md` (2), `docs/cockpit-lot.md`, `docs/pilote.md`, D-050, D-023, D-048, fiches AF-91, AF-76, AF-74, AF-73, AF-14.

## 2. Rejouabilité

[CONSTAT] le script relancé avec le suffixe `-bis` sur **une seconde copie fraîche** de chaque dépôt et d'archi aux
mêmes commits a redonné, pour les **quatre missions et les deux budgets** de B, des manifestes identiques octet pour
octet (`cmp` sans écart sur les 8 paires, 2026-12-03). Les copies `-bis` n'ont pas été gardées (identiques).

## 3. Informations critiques (grille de `../corpus.md`, inchangée)

P = présente · p = partielle · ✗ = manquante. A : `../resultats.md` § 7 (AM-12, non remesuré). B : consignes de A +
texte assemblé (`.txt`). B+A′ : B+A′ assemblé + JSON de `contexte`. Relevé par recherche de chaînes (`releve.mjs`) puis lecture.

### M1 AM-8
| Info | A | B 4k | B 8k | B+A′ | Preuve B |
|---|---|---|---|---|---|
| I1 graphe | P | P | P | P | fiche, `src/graph.mjs:1-2` |
| I2 `analyzeScript` | P | P | P | P | fiche |
| I3 `cmd` | P | P | P | P | fiche, `bin/archimetrics.mjs:40-41` |
| I4 contrats JSON | p | p | p | p | `state.md` cite les schémas ; section README absente |
| I5 interdits | P | P | P | P | frontmatter |
| I6 seuils du projet | ✗ | ✗ | ✗ | ✗ | `state.md:150` donne des mesures de scribe, pas les seuils |
| I7 lieu de la mesure | P | P | P | P | fiche et `state.md` inclus |
Critère : A non · B 4k non · B 8k non (I6, aucun code) · B+A′ non (I6), hors budget (8 464).

### M2 AM-9
| Info | A | B 4k | B 8k | B+A′ 4k | B+A′ 8k | Preuve B |
|---|---|---|---|---|---|---|
| I1 limites et défauts | P | p | p | P | P | fiche : `docMaxLines: 200` seul chiffré ; 8k : exemple du README (89-110) [À VÉRIFIER : P ?] |
| I2 forme d'une violation | P | P | P | P | P | fiche : « `key`, `value` et `limit` » |
| I3 chemin baseline / diff | p | p | p | p | p | fiche, sans fichier |
| I4 défaut `null`, interdit | P | P | P | P | P | fiche |
| I5 2 048 / 6 144 | P | P | P | P | P | fiche, D-121 |
| I6 test à imiter | ✗ | ✗ | ✗ | p | p | A′ : `test/metrics.test.mjs` listé |
Critère : A non · B non (I1 p, I6 ✗) aux deux budgets · B+A′ **tenu** (4k hors budget : 5 182 ; **8k dans le budget : 7 470**).

### M3 AM-11
| Info | A | B 4k | B 8k | Preuve B |
|---|---|---|---|---|
| I1 issue #5, cadre #2 | p | p | p | fiche + fiche-cadre AM-10 (plan #5 à #9) ; texte des issues absent |
| I2 assembleurs existants | ✗ | ✗ | p | 8k : README § `archimetrics contexte` ; AF-86 et archi absents |
| I3 persistances | ✗ | ✗ | ✗ | « persistance » nommée |
| I4 portes LLM, D-007 | ✗ | ✗ | ✗ | 8k : `state.md` dit `src/llm/` absent, faux à la base `086e7be` (le dossier existe) |
| I5 statuts AM-5/8/9 | p | p | p | identifiants cités |
| I6 onglets du cockpit | ✗ | ✗ | ✗ | « onglet Documents (#9) » |
| I7 D-034, D-007 | ✗ | ✗ | ✗ | « confidentialité » nommée |
Critère : non tenu partout.

### M4 AF-94
| Info | A | B 4k | B 8k | B+A′ | Preuve B |
|---|---|---|---|---|---|
| I1 chaîne de `.filter` | P | p | p | P | fiche (`etat.js:169-196` décrit, sans le code) ; A′ : `etat.js` entier |
| I2 geste bloqué | P | P | P | P | fiche « `commande: null` … raison » |
| I3 catalogue `gestes.js` | p | p | p | p | fiche ; A′ : `gestes.js` retiré |
| I4 `v.autres`, `lot.js` | p | p | p | P | fiche ; A′ : `VueLot.vue`, `lot.js` entiers |
| I5 tests | p | p | p | p | fiche ; A′ : tests listés |
| I6 interdit | P | P | P | P | frontmatter |
| I7 SC-1 | P | P | P | P | fiche, critère |
| I8 15 fichiers, seuils | p | p | P | p | 8k : fiche AF-74 (« au-delà du seuil de 15 ») + seuils des consignes |
Critère : A tenu (réserve) · B non (I1 p, pas de contenu d'`etat.js`) · B+A′ tenu, **hors budget** (29 092).

## 4. Synthèse (P / p / ✗ ; critère)

| Mission | A | B 4k | B 8k | B+A′ 4k | B+A′ 8k |
|---|---|---|---|---|---|
| M1 | 5/1/1 non | 5/1/1 non | 5/1/1 non | 5/1/1 non (8 464) | 5/1/1 non (8 464) |
| M2 | 4/1/1 non | 3/2/1 non | 3/2/1 non | 4/2/0 oui (5 182) | 4/2/0 **oui (7 470)** |
| M3 | 0/2/5 non | 0/2/5 non | 0/3/4 non | = B | = B |
| M4 | 4/4/0 oui | 3/5/0 non | 4/4/0 non | 5/3/0 oui (29 092) | 5/3/0 oui (29 092) |
| Critères tenus | 1/4 | 0/4 | 0/4 | 2/4, tous hors budget | 2/4, dont 1 dans le budget (M2) |
