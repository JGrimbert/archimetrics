# Remesure des paquets de contexte après AM-18 et AM-19 (AM-21)

Le moteur documentaire, étendu au code et aux dépôts liés (AM-18) et réglé sur la fiche (AM-19), apporte-t-il
désormais à chaque mission au moins ce que le contexte actuel (A) lui apporte ? D-129 (b), étape 3 ; issue
JGrimbert/archimetrics#4 ; base : `mesure-comparee.md` (AM-17). Aucune session d'agent relancée, aucun LLM, aucun
réseau.

- Protocole, écrit et commité seul avant toute mesure : `mesures/remesure/protocole.md` (commit `1d503e8`).
- Résultats, manifestes, suivi des manques et périmètre des idées : `mesures/remesure/resultats.md`,
  `mesures/remesure/manifestes/` (commit `2148255`). Scripts : `mesures/remesure/annexe-scripts.md`.

## 1. En bref

- **[CONSTAT] La condition « B au moins A » est tenue sur les 4 missions, à 4 000 comme à 8 000**
  (`mesures/remesure/resultats.md` § 5). B égale A sur M1, M2 et M4, et le dépasse d'une information partielle sur
  M3 à 8 000. Chez AM-17, B reculait sur M2 et M4.
- **[CONSTAT] B tient désormais le critère de M4** (1/4, comme A), dans le budget, à 4 000 (3 861 jetons) : l'extrait
  `src/cockpit/etat.js:148-227` entre par la référence `fichier:lignes` de la fiche (AM-18 + AM-19).
- **[CONSTAT] B + A′ tient M2 aux deux budgets, dans le budget** (3 998 et 7 996), mais perd M4 : `contexte` réduit
  `etat.js` en signatures. A + B (A plus B à 8 000) ne gagne qu'une information partielle (M3 I2) pour 7 992 à 8 000
  jetons de plus.
- **[CONSTAT] 2 des 17 manques d'AM-17 sont levés** (M2 I1, M4 I1), tous deux par le code inventorié et désigné
  par la fiche ; 1 recule (M4 I8 à 8 000). Les 15 restants viennent surtout du **classement** (8), plus de
  l'inventaire (3) que du budget (1).
- **[CONSTAT] Le paquet est rejouable à chemin égal** (M2 identique octet pour octet) ; **pas d'un dossier à
  l'autre pour un dépôt lié sans `package.json`** (M3 : `project_id` d'ArchiRouteur = nom du dossier).
- **[CONSTAT] Périmètre des idées** : AF-29 ne propose aucun fichier pour 5 idées sur 6 (aucun terme dans un texte en
  prose), 4 vrais sur 7 pour la sixième ; `chercher` désigne toujours le bon dépôt mais ne retrouve que 5 fichiers vrais
  sur 90 proposés.

## 2. Protocole reproductible

| Mission | Dépôt du lot @ base | archi @ acceptation | Dépôts liés `--depot` |
|---|---|---|---|
| M1 AM-8 | ArchiMetrics `a97a48a` | `e30393d` | — |
| M2 AM-9 | ArchiMetrics `edb6b7d` | `3f9f98a` | — |
| M3 AM-11 | ArchiMetrics `086e7be` | `aa66401` | ArchiForge `665c06c`, ArchiRouteur `6abb018` |
| M4 AF-94 | ArchiForge `d42d657` | `cdd8562` | — |

Copies `git clone --no-checkout` puis `checkout` dans `%TEMP%/am21`. Outil : ArchiMetrics **`793e6d3`** (AM-19).

```
node bin/archimetrics.mjs paquet --lot <id> --inclure archi:<projet>:lots/<id> --budget <T> \
     --root <copie> --archi <copie d'archi> [--depot <copie>]… (--json | --texte)          # sans --requete
node bin/archimetrics.mjs contexte <cibles du périmètre> --budget <T/2> --json --root <copie>
```

Seul changement par rapport à AM-17 : **requête dérivée de la fiche** (`--lot` sans `--requete`), gardée dans
chaque manifeste (champ `requete`). `--max` 20, T = 4 000 et 8 000. B+A′ : `paquet` à `max(0, T − coût de A′)`,
coût = `ceil(caractères du JSON / 4)`. A + B : jetons de A + B 8 000, meilleur statut des deux.

**Écart** [CONSTAT] : `contexte` a échoué depuis le bac (pas de `node_modules`) et a été relancé au même commit
depuis `C:/jgr/archimetrics`, comme chez AM-17.

## 3. Tableau A / B / A + B / B + A′, à côté d'AM-17

P/p/✗ · critère · jetons. AM-17 entre crochets (`mesure-comparee.md` § 3). A : prompt d'ArchiForge (AM-12).

| Mission | A | B 4 000 | B 8 000 | A + B | B+A′ 4 000 | B+A′ 8 000 |
|---|---|---|---|---|---|---|
| M1 | 5/1/1 · non · 1 778 | 5/1/1 · non · 3 920 [5/1/1 non] | 5/1/1 · non · 7 992 [5/1/1 non] | 5/1/1 · non · 9 770 | 5/1/1 · non · 3 993 [8 464] | 5/1/1 · non · 7 935 [8 464] |
| M2 | 4/1/1 · non · 2 352 | 4/1/1 · non · 3 959 [3/2/1] | 4/1/1 · non · 7 899 [3/2/1] | 4/1/1 · non · 10 251 | 4/2/0 · **oui** · 3 998 [oui hors budget] | 4/2/0 · **oui** · 7 996 [oui] |
| M3 | 0/2/5 · non · 1 940 | 0/2/5 · non · 3 976 [0/2/5] | 0/3/4 · non · 7 996 [0/3/4] | 0/3/4 · non · 9 936 | = B | = B |
| M4 | 4/4/0 · oui · 3 902 | 4/4/0 · **oui** · 3 861 [3/5/0 non] | 4/4/0 · **oui** · 7 908 [4/4/0 non] | 4/4/0 · oui · 11 810 | 4/4/0 · non · 5 678 [oui, 29 092] | 4/4/0 · non · 7 904 [oui, 29 092] |

[CONSTAT] B remplit son budget (96 à 99,9 %) sans dépassement. Les passages inclus se répartissent maintenant entre
sélection explicite (la fiche), **références de la fiche** (2 à 8 par paquet) et recherche ; M4 à 4 000 n'a que la
fiche et ses références. [CONSTAT] `contexte` coupe enfin ses cibles (AM-19), mais son JSON coûte jusqu'à deux fois la
part T/2 (M4 : 4 184 pour 2 000), l'outil ne comptant que les textes ; seul M4 à 4 000 sort de T.

## 4. Verdict sur la condition de bascule (D-129)

| Mission | B 4 000 | B 8 000 | Raison |
|---|---|---|---|
| M1 | **tenue** | **tenue** | relevé identique à A (I6 manque des deux côtés) |
| M2 | **tenue** | **tenue** | I1 désormais P (`src/config.mjs:10-49`), égal à A partout |
| M3 | **tenue** | **tenue** | égal à A ; à 8 000, I2 passe de ✗ à p |
| M4 | **tenue** | **tenue** | égal à A ; critère tenu (`etat.js` 160-215 présent) |

**[CONSTAT] La condition « B tient au moins A sur chaque mission » est tenue aux deux budgets.** [INTERPRÉTATION]
Elle l'est par **égalité**, pas par gain : B n'apporte aucune information critique qui manquait à A, sauf une
partielle (M3 I2 à 8 000), et ne tient qu'un critère sur 4, comme A. La condition est donc tenue au sens de D-129
(ne rien perdre), pas au sens « corriger la pauvreté de A ». [INTERPRÉTATION] Les deux gains sur AM-17 tiennent
à un même mécanisme — la fiche cite `fichier:lignes`, le paquet recopie ces lignes — c'est-à-dire ce que faisait déjà
A par les extraits AF-86 : B **reproduit** A sur ce point, en budget borné et traçable.

## 5. Manques : suivi d'AM-17 et causes restantes

Détail : `mesures/remesure/resultats.md` § 6. Sur les 17 informations partielles ou manquantes en B chez AM-17 :
- **levées (2)** : M2 I1 et M4 I1, par **inventaire du code + référence de la fiche** [CONSTAT] ;
- **améliorée sans changer de case (1)** : M3 I5 (statuts AM-8, AM-9 lisibles par la référence de la fiche ; AM-5
  sans fiche) ;
- **recul (1)** : M4 I8 à 8 000 (P → p) : la fiche AF-74 (778 jetons, rang 17) est exclue `budget`, les références de
  la fiche passant d'abord ;
- **restantes, par cause principale** : classement 8 (M1 I4, M1 I6, M2 I3, M3 I2, M3 I4, M3 I6, M3 I7, M4 I5),
  inventaire 3 (M3 I1 issues GitHub, M3 I5 AM-5, M4 I4 découpage `.vue` : `VueLot.vue:148-150` ne recoupe aucun
  passage), `score` 1 (M2 I6, `test/metrics.test.mjs` rang 32), `budget` 1 (M4 I8), portée lexicale 1 (M3 I3),
  référence réduite à l'en-tête 1 (M4 I3, `gestes.js` cité sans lignes).

[CONSTAT] **Aucun manque n'a été levé par le dépôt lié, le bonus de projet ou le remplissage continu.** Pour M3, les
dépôts liés ajoutent 2 273 + 58 passages candidats mais un seul entre (`archirouteur:docs/R-0-criteres.md`, une copie
de critères) ; les porteurs utiles d'ArchiForge sont aux rangs 47 (`ui/`), 1 201 (`src/sources/contexte.js`), ou
absents (`src/base/schema.js`). [INTERPRÉTATION] Le basculement de cause par rapport à AM-17 est net : l'inventaire,
cause de 13 manques sur 17, n'en explique plus que 3 ; **le classement est devenu la contrainte principale**, et la
requête dérivée — plus longue — n'a pas rapproché les documents qui ne partagent pas son vocabulaire.

## 6. Périmètre proposé des idées

Détail : `mesures/remesure/resultats.md` § 7 (6 idées : AF-46, AF-49, AF-72, AF-74, AF-75, AF-80 ; 37 fichiers vrais).

| | Fichiers vrais retrouvés | Faux positifs | Bon dépôt |
|---|---|---|---|
| AF-29 (`perimetre.js`) | 4 sur 7 proposés (tous sur AF-49) ; `test/**` couvre 14 tests vrais | 3 | sans objet (dépôt imposé) |
| `chercher` (15 fichiers) | 5 sur 90 | 85 | 6/6 |

[CONSTAT] AF-29 est **précis quand il a des termes, muet sinon** : 5 idées sur 6 n'en donnent aucun utilisable
(textes en prose, ou terme trop général). [CONSTAT] `chercher` est **toujours bavard et rarement juste** : ses premiers
fichiers sont des fixtures (`test/fixtures/archi/lots/*.md`), des copies de critères d'autres lots et les modules qui
portent le mot « idée ». [INTERPRÉTATION] Ni l'un ni l'autre ne désigne aujourd'hui un périmètre fiable ; le seul
apport net de `chercher` est le dépôt.

## 7. Limites

- **Notation par le même agent**, sans relecture ; une case [À VÉRIFIER] (M3 I4 à 8 000, `claude -p` cité par ArchiRouteur).
- **Présence ≠ utilité** ; la grille ne mesure pas l'effet sur la réussite du lot.
- **Aucune session relancée** : B est comparé à A sur le paquet initial, pas sur la consommation réelle d'une session.
- **Jetons estimés seulement** (`caractères/4`) ; A′ compté en JSON (règle d'AM-12).
- **Corpus de 4 missions**, **connu des auteurs d'AM-18 et AM-19** : les réglages (références `fichier:lignes`,
  `--depot`) ont été conçus en lisant les manques de ce corpus ; le risque de sur-ajustement est réel et non mesuré.
- **Les fiches du corpus citent déjà des `fichier:lignes`** (constats écrits à la rédaction) : les deux gains en
  dépendent ; une fiche sans citations n'en profiterait pas.
- **Idées peu nombreuses** (6, un seul dépôt, ArchiForge) ; vérité = fichiers du run, qui inclut des fichiers que
  l'idée ne pouvait pas annoncer (fixtures, `style.css`).
- **Rejouabilité partielle** : identique à chemin égal ; le `project_id` d'un dépôt lié sans `package.json` dépend
  du nom de son dossier.

## 8. Recommandations (propositions à l'auteur)

1. **D-128 volet (a) — bascule : oui, à conditions.** [PROPOSITION] La condition de D-129 est tenue : on peut
   remplacer les extraits AF-86 par B **à 8 000** (4 000 suffit au relevé, mais 8 000 garde la marge que M3 I2
   montre et coûte moins que A + B). Conditions proposées : (i) la fiche continue de citer `fichier:lignes` (c'est ce
   qui porte M2 I1 et M4 I1) — à écrire dans la consigne de rédaction des fiches ; (ii) corriger d'abord le
   `project_id` des dépôts liés sans `package.json` (rejouabilité) ; (iii) ne **pas** basculer sur B + A′ tant que
   `contexte` réduit en signatures les lignes que la fiche cite (perte de M4). [INTERPRÉTATION] A + B n'est pas
   justifié : +7 992 à +7 996 jetons pour une seule information partielle.
2. **Périmètre proposé : garder AF-29, ne pas passer à `chercher` ; combiner seulement pour le dépôt.** [PROPOSITION]
   AF-29 reste le meilleur quand il parle ; quand il est muet (aucun terme), proposer le dépôt désigné par
   `chercher` sans liste de fichiers, plutôt que 15 fichiers dont 14 faux. Écarter des résultats de `chercher`
   les fixtures et les `docs/*-criteres.md` avant toute autre comparaison.
3. **Sous-chantier #3 (LLM local) : toujours pas utile.** [INTERPRÉTATION] Aucun manque restant n'est une
   information présente mais mal résumée ; les manques sont de classement (documents sans vocabulaire commun) et
   d'inventaire (issues). Un LLM local pourrait servir à **réécrire la requête** (portée lexicale : D-007, schéma
   SQLite), mais c'est une autre question que la synthèse ; à cadrer séparément si l'auteur le souhaite.
4. **Réglages que les manques désignent** [PROPOSITION], par ordre d'effet attendu :
   - **référence de chemin sans lignes** : prendre plus que l'en-tête (au moins les déclarations exportées), M4 I3 ;
   - **découpage `.vue`** : qu'une référence `fichier.vue:a-b` recoupe un passage (M4 I4, référence introuvable) ;
   - **`test/**` du périmètre** : désigner au moins un test voisin des cibles (M2 I6, rang 32) ;
   - **budget des références de la fiche** : ne pas laisser les références évincer les fiches de décision les mieux
     classées (M4 I8, recul) ;
   - **`project_id` des dépôts liés** : nom du dépôt d'origine plutôt que celui du dossier ;
   - **dépôts liés** : sans gain sur M3 tant que le classement ne rapproche pas `src/sources/contexte.js` d'une
     requête d'audit ; un bonus pour les chemins cités dans le texte de la fiche (et non seulement entre accents
     graves) serait à mesurer.
