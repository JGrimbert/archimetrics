# Protocole de la remesure (AM-21) — écrit avant toute mesure

Ce fichier est commité **seul et en premier**, avant tout manifeste et tout résultat (critère 1 de la fiche AM-21).
Il ne contient aucun chiffre mesuré. Base : la mesure comparée d'AM-17 (`../../mesure-comparee.md`, § 2 à § 4 et § 7 ;
`../comparee/protocole.md`) ; grille d'informations critiques : `../corpus.md` (AM-12), **inchangée**. D-129 (b),
étape 3.

## 1. Corpus et états des sources (inchangés depuis AM-17)

| Mission | Dépôt du lot @ `verification.diff.base` | archi @ acceptation de la fiche | Dépôts liés `--depot` (écrits d'avance) |
|---|---|---|---|
| M1 AM-8 | ArchiMetrics `a97a48a` | `e30393d` (2026-11-27T08:08:36+01:00) | aucun |
| M2 AM-9 | ArchiMetrics `edb6b7d` | `3f9f98a` (2026-12-02T04:04:56+01:00) | aucun |
| M3 AM-11 | ArchiMetrics `086e7be` | `aa66401` (2026-12-02T23:59:37+01:00) | **ArchiForge**, **ArchiRouteur** |
| M4 AF-94 | ArchiForge `d42d657` | `cdd8562` (2026-12-02T23:05:56+01:00) | aucun |

[INTERPRÉTATION, écrite d'avance] M1 et M2 se jouent dans un seul dépôt (code d'ArchiMetrics) ; M4 aussi (code
d'ArchiForge ; les seuils viennent des consignes). M3 lit quatre dépôts (`../corpus.md`, documents nécessaires) :
ArchiForge et ArchiRouteur sont passés par `--depot`, archi par `--archi`.

Dépôt lié : dernier commit de sa branche courante antérieur ou égal à la date d'acceptation de la fiche
(`git rev-list -1 --before=<date> HEAD` sur la copie), commit écrit dans les résultats. Copies, dans `<tmp>` =
`%TEMP%/am21` (hors du worktree) :

```
git clone -q --no-checkout C:/jgr/<dépôt> <tmp>/<M>-<dépôt>  && git -C <tmp>/<M>-<dépôt> checkout -q <commit>
```

Ni worktree, ni écriture dans un dépôt source ; le cache éventuel de l'outil s'écrit sous `--root` (copie).

## 2. Outil

ArchiMetrics **`793e6d3`** (AM-19, `main` au départ du lot), lancé depuis le bac : `node <bac>/bin/archimetrics.mjs`.
`contexte` dépend de `typescript` absent du bac (écart connu d'AM-17 § 2.2) : s'il échoue, il est relancé au même
commit depuis `C:/jgr/archimetrics` (HEAD `793e6d3`, arbre propre, `node_modules` présent), en lecture seule.

## 3. Seul changement par rapport à AM-17 : la requête (D-129)

`paquet` et `chercher` sont lancés avec `--lot <id>` **sans `--requete`** : la requête est dérivée de la fiche
(AM-19 : chantier, premier paragraphe de l'objectif, chemins du périmètre). La requête effective rendue (champ
`requete` de la sortie `--json`) est gardée. Le reste est identique à AM-17 :

| Paramètre | Valeur |
|---|---|
| `--lot` | `AM-8`, `AM-9`, `AM-11`, `AF-94` |
| `--inclure` | la fiche du lot : `archi:<projet>:lots/<id>` |
| `--max` | défaut (20) |
| `--budget` | **4 000** et **8 000** jetons estimés |
| `--root` / `--archi` / `--depot` | copies du § 1 |
| sorties | `--json` (gardé) et `--texte` (relevé) |

## 4. Configurations

- **A** : reprise d'AM-12 (`../resultats.md` § 2 et § 7, recopiée par `../comparee/resultats.md` § 3), **non
  remesurée** : consignes + fiche + extraits AF-86.
- **B** : consignes de A + paquet seul (`--budget T`), à la place des extraits AF-86.
- **A + B** : prompt de A **plus** B à 8 000 en complément (AM-17 § 7, point 1). Coût = jetons de A + jetons de B
  8 000 ; relevé = meilleur statut de A et de B 8 000 par information (le prompt contient les deux). Un seul budget
  (8 000), comme la proposition d'AM-17.
- **B + A′** : `contexte <cibles de code du périmètre> --budget T/2 --json` (cibles d'AM-17, `../comparee/annexe-scripts.md`),
  coût = `ceil(caractères du JSON / 4)`, puis `paquet … --budget max(0, T − coût)`. M3 n'a aucune cible : = B.

## 5. Relevés

Pour chaque mission, configuration et budget : manifeste `archi.doc.context-pack/1` (`manifestes/<M>-<B|BA>-<T>.json`,
sortie `--json` entière, requête effective comprise), texte assemblé (`.txt`), JSON de `contexte` ; jetons estimés,
inclus par raison (sélection explicite, référence de la fiche, résultat de recherche), exclus par motif, dépassements.
Informations critiques de `../corpus.md` relevées dans consignes de A + texte assemblé (+ JSON de A′), recherche de
chaînes puis lecture, P / p / ✗ selon la définition de `../corpus.md` ; critère de réussite par mission tel qu'écrit.

**Comparaison à AM-17** : pour chaque information partielle ou manquante en B chez AM-17 (`../../mesure-comparee.md`
§ 4, 17 informations), statut maintenant et cause qui l'a levée ou non : inventaire du code, dépôt lié, requête
dérivée, référence de la fiche, bonus de projet, remplissage continu. Chaque manque restant est rattaché à une cause :
inventaire, classement, exclusion motivée (`budget`, `score`, `doublon`, `périmé`), portée lexicale (vérifiée par
`chercher --lot <id> --max 2000 --json` sur les mêmes copies).

## 6. Condition de bascule (D-129, reprise sans changement)

**B tient au moins A sur chaque mission** : pour chaque information critique, statut de B ≥ statut de A
(P > p > ✗), **et** critère de réussite tenu partout où A le tient. Jugée par mission et par budget ; tenue si elle
l'est sur les 4 missions à un même budget. Pour A + B : gain d'informations critiques par rapport à A et coût en
jetons.

## 7. Rejouabilité

M2 et M3 (B, deux budgets ; M3 car il passe par `--depot`) : même commande `paquet --json` sur une **seconde copie**
fraîche des mêmes commits (`-bis`), comparaison octet pour octet.

## 8. Périmètre proposé des idées (D-129, non mesuré par AM-17)

**Critère de choix** : idées de `archi:idees/` au statut `fiche`, dont le lot est `validé` et a un run avec
`verification.diff`, **datées après l'arrivée de `src/analyse/perimetre.js` dans ArchiForge** (`070c5b3`,
2026-11-30T10:47:05+01:00) — avant, AF-29 n'existe pas au « dernier commit antérieur à l'idée ». Lu dans archi à
`9518a3d` (acceptation d'AM-21). Idées retenues (6) :

| Idée | Lot | Run |
|---|---|---|
| `20261130-1207-attentes-du-cockpit-visi` | AF-46 | `archiforge-AF-46-20261130-1422` |
| `20261130-1448-parcours-du-lot-en-plan` | AF-49 | `archiforge-AF-49-20261130-1822` |
| `20261130-1840-diff-des-commits-du-lot` | AF-80 | `archiforge-AF-80-20261201-2304` |
| `20261201-1248-amelioration-de-la-vue-s` | AF-72 | `archiforge-AF-72-20261201-1412` |
| `20261201-1359-amelioration-mesures` | AF-75 | `archiforge-AF-75-20261201-1821` |
| `20261201-1521-gestes-de-la-page-issue` | AF-74 | `archiforge-AF-74-20261201-1806` |

Écartées : idées antérieures à `070c5b3` (AF-28, AF-27, AF-30, AF-37 à AF-40, F-23, UC-24) ; `20261130-1059` (AF-42
`prévu`, pas de run).

Pour chaque idée, date `d` = champ `date:` de l'idée ; copies d'ArchiForge, d'ArchiMetrics, d'ArchiRouteur et d'archi
au dernier commit antérieur à `d` ; texte = corps de l'idée (frontmatter retiré).
- **AF-29** : `perimetreDeLIdee({ id, texte, lot, depot, git, cache })` du `src/analyse/perimetre.js` **de la copie
  d'ArchiForge**, `git` réduit à `commit` et `chercherTermes` (`git grep -o -z -F -I`, lecture seule), sans écriture.
- **`chercher`** : `archimetrics chercher "<texte>" --root <copie ArchiForge> --depot <copie ArchiMetrics> --depot
  <copie ArchiRouteur> --archi <copie archi> --max 2000 --json` ; liste = les 15 premiers fichiers distincts d'un dépôt
  (artefacts `git:…`, hors fiches et décisions d'archi), par rang.
- **Vérité** : fichiers modifiés par les commits du run (`commits`), `git show --name-only` ; le fichier
  `docs/<lot>-criteres.md` (preuve de fin) est retiré de la vérité et des propositions.
- **Mesures** : fichiers vrais retrouvés (sur 15 au plus), faux positifs, bon dépôt désigné (premier fichier dans le
  dépôt du lot) ; l'entrée `test/**` d'AF-29 est comptée à part (nombre de fichiers `test/` vrais qu'elle couvre).

## 9. Interdits rappelés

Aucun LLM, aucune session d'agent, aucune requête réseau ; aucune modification de code, test, schéma, configuration,
ni des fichiers d'AM-12 et d'AM-17 ; rien n'est écrit hors de `<tmp>` et de `docs/document-context-engine/remesure*`.
