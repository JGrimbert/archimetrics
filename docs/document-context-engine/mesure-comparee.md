# Mesure comparée des paquets de contexte (AM-17)

Le paquet du moteur documentaire (`archimetrics paquet`, AM-16) apporte-t-il aux agents les informations critiques
qui manquaient au contexte actuel (A), à budget égal ? Seconde moitié de l'issue JGrimbert/archimetrics#4 ; base :
`mesure-initiale.md` (AM-12), § 6. Aucune session d'agent relancée, aucun LLM, aucun réseau.

- Protocole, écrit et commité seul avant toute mesure : `mesures/comparee/protocole.md` (commit `60cbd1a`).
- Résultats détaillés et manifestes : `mesures/comparee/resultats.md`, `mesures/comparee/manifestes/` (commit `c9d2181`).
- Scripts : `mesures/comparee/annexe-scripts.md`.

## 1. En bref

- **[CONSTAT] À budget fixé, B ne tient le critère de réussite d'aucune mission** (0/4 à 4 000 comme à 8 000), contre
  1/4 pour A (`mesures/comparee/resultats.md` § 4). B égale A sur M1, recule sur M2 et M4, gagne une information
  partielle sur M3 à 8 000.
- **[CONSTAT] B recule là où A tenait par un extrait de code** : les extraits AF-86 (`src/config.mjs:39-43`,
  `src/cockpit/etat.js:169-212`) que B remplace ne sont pas dans l'inventaire, qui ne lit que des `.md` et archi
  (`inventaire.md`). M2 I1 et M4 I1 passent de P à p.
- **[CONSTAT] B+A′ tient 2 missions sur 4 (M2, M4), mais une seule dans le budget** : M2 à 8 000 (7 470 jetons). A′
  garde ses cibles entières et coûte 7 323 (M1) à 27 598 (M4) jetons, au-delà de sa part T/2.
- **[INTERPRÉTATION] Les manques restants viennent surtout de l'inventaire** (code, autres dépôts, issues) : 13 des 17
  informations partielles ou manquantes en B (§ 4). Le classement et le budget n'en expliquent qu'une minorité.
- **[CONSTAT] Le paquet est rejouable** : 8 manifestes B relancés sur des copies fraîches, identiques octet pour octet.

## 2. Protocole reproductible

### 2.1 État des sources

| Mission | Dépôt du lot @ `verification.diff.base` | archi @ acceptation de la fiche | Requête (`chantier:`) |
|---|---|---|---|
| M1 AM-8 | ArchiMetrics `a97a48a` | `e30393d` | `evolution` |
| M2 AM-9 | ArchiMetrics `edb6b7d` | `3f9f98a` | `Plafond de taille des \`CLAUDE.md\` — …` |
| M3 AM-11 | ArchiMetrics `086e7be` | `aa66401` | `Audit de l'existant et cadrage du Document Context Engine — …` |
| M4 AF-94 | ArchiForge `d42d657` | `cdd8562` | `« Autres gestes » complet — …` |

Copies par `git clone --no-checkout C:/jgr/<dépôt>` puis `git checkout <commit>` dans `%TEMP%/am17` ; aucun écart :
les quatre états antérieurs étaient atteignables. Outil : ArchiMetrics `2898831` (AM-16, version `0.1.0`).

### 2.2 Commandes

```
node bin/archimetrics.mjs paquet --requete "<chantier:>" --lot <id> --inclure archi:<projet>:lots/<id> \
     --budget <T> --root <copie du dépôt> --archi <copie d'archi> (--json | --texte)
node bin/archimetrics.mjs contexte <cibles de code du périmètre> --budget <T/2> --json --root <copie du dépôt>
```

B : `--budget T` ; B+A′ : `contexte` à T/2, coût = `ceil(caractères du JSON / 4)`, puis `paquet` à `max(0, T − coût)`.
`--max` par défaut (20). T = 4 000 et 8 000. Relevé : recherche de chaînes puis lecture, grille de `mesures/corpus.md`.

**Écart** [CONSTAT] : `contexte` a échoué depuis le bac (`typescript` absent, le bac n'a pas `node_modules`) ; il a été
relancé depuis `C:/jgr/archimetrics`, au même commit `2898831`. `paquet` n'en dépend pas (commit `2898831` d'AM-16).

## 3. Tableau A / B / B+A′

Jetons estimés du paquet initial ; A = prompt d'ArchiForge (consignes + fiche + extraits), `mesures/resultats.md` § 2.
B et B+A′ s'ajoutent aux consignes de A (632 / 870 / 1 031 / 1 031), non comptées dans T.

| Mission | A : jetons, P/p/✗, critère | B 4 000 | B 8 000 | B+A′ 4 000 | B+A′ 8 000 |
|---|---|---|---|---|---|
| M1 | 1 778 · 5/1/1 · non | 3 613 · 5/1/1 · non | 7 892 · 5/1/1 · non | 8 464 · 5/1/1 · non | 8 464 · 5/1/1 · non |
| M2 | 2 352 · 4/1/1 · non | 3 884 · 3/2/1 · non | 7 761 · 3/2/1 · non | 5 182 · 4/2/0 · oui (hors budget) | 7 470 · 4/2/0 · **oui** |
| M3 | 1 940 · 0/2/5 · non | 3 776 · 0/2/5 · non | 7 482 · 0/3/4 · non | = B | = B |
| M4 | 3 902 · 4/4/0 · oui | 3 646 · 3/5/0 · non | 7 710 · 4/4/0 · non | 29 092 · 5/3/0 · oui (hors budget) | 29 092 · 5/3/0 · oui (hors budget) |

[CONSTAT] B remplit son budget (91 à 99 %) sans jamais le dépasser ; la fiche, gardée en tête, en prend 851 à
1 494 jetons. Le reste va à des documents voisins : `state.md` (M1), décisions et fiches d'autres projets (M2 :
SC-1 de scribe, AF-88, F-29), décisions d'autres chantiers (M3 : D-072, D-075, D-057), docs du cockpit (M4).
[INTERPRÉTATION] doubler le budget de 4 000 à 8 000 ne change le relevé qu'en deux cases (M3 I2, M4 I8) : le budget
n'est pas la contrainte principale.

## 4. Diagnostic des manques de B

Rangs lus par `archimetrics chercher <requête> --lot <id> --max 2000 --json` sur les mêmes copies (`rangs.mjs`).

| Info (B) | Cause | Preuve |
|---|---|---|
| M1 I4 p | **classement / portée lexicale** : la requête `evolution` ne touche le README qu'au rang 61 (§ titre) ; la section des contrats JSON ne répond pas | rangs M1 |
| M1 I6 ✗ | **inventaire (code)** : les seuils sont dans `src/config.mjs` (défauts) ; consignes de l'époque sans seuils | AM-12 § 7 |
| M2 I1 p | **inventaire (code)** : défauts dans `src/config.mjs:39-43` ; un exemple du README (rang 21) n'entre qu'à 8 000 | rangs M2 |
| M2 I3 p | **inventaire (code)** : `src/baseline.mjs`, `src/diff.mjs` | — |
| M2 I6 ✗ | **inventaire (code)** : `test/` n'a aucun passage | rangs M2 : « aucun résultat » |
| M3 I1 p | **inventaire (autre source)** : texte des issues GitHub hors inventaire (et hors réseau) | — |
| M3 I2 ✗/p | **inventaire (autre dépôt, code)** : AF-86 est `archiforge:src/sources/contexte.js`, archi `scripts/context.mjs` ; la fiche AF-86 n'arrive qu'au rang 277 (**classement**, exclue `score`) | rangs M3 |
| M3 I3 ✗ | **inventaire (autre dépôt)** : SQLite d'ArchiForge | — |
| M3 I4 ✗ | **inventaire (code, autre dépôt)** : `src/llm/`, `claude -p` d'ArchiForge ; D-007 sans aucun terme commun avec la requête (**portée lexicale**) ; à 8 000, `state.md` affirme `src/llm/` absent alors qu'il existe : passage `confirmé` mais **périmé sur le fond** | rangs M3 ; `M3-depot/src/llm` |
| M3 I5 p | **classement** : fiches AM-8 (rang 107), AM-9 (rang 161) exclues `score` ; AM-5 sans fiche dans archi à `aa66401` (**inventaire**) | rangs M3 |
| M3 I6 ✗ | **inventaire (autre dépôt)** : onglets dans `archiforge:ui/` | — |
| M3 I7 ✗ | **classement** : D-034 au rang 67 (exclue `score`) ; D-007 : **portée lexicale** (aucun terme commun) | rangs M3 |
| M4 I1 p | **inventaire (code)** : `src/cockpit/etat.js` ; la fiche le désigne | — |
| M4 I3, I4, I5 p | **inventaire (code)** : `gestes.js`, `VueLot.vue`, `lot.js`, `ui/**/*.test.js` | — |
| M4 I8 p (4 000) | **exclusion `budget`** : fiche AF-74 (« seuil de 15 »), premier passage exclu pour budget, incluse à 8 000 | `M4-B-4000.json` |

Décompte sur les 17 informations partielles ou manquantes en B (à l'un au moins des deux budgets), par cause
principale : inventaire 13, classement 3 (M1 I4, M3 I5, M3 I7), exclusion `budget` 1 (M4 I8), `score` seul 0,
`périmé` 0, `doublon` 0 ; portée lexicale en cause secondaire pour 3 (M1 I4, M3 I4, M3 I7).

## 5. Limites

- **Notation par le même agent** que la mesure, sans relecture ; une case est notée [À VÉRIFIER] (M2 I1 à 8 000).
- **Présence ≠ utilité** ; la grille ne mesure pas l'effet sur la réussite du lot.
- **Aucune session relancée** : B est comparé à A sur le paquet initial, pas sur la consommation réelle.
- **Jetons estimés seulement** (`caractères/4`) ; A′ compté en JSON (règle d'AM-12).
- **Corpus de 4**, missions déjà menées ; les fiches au commit d'acceptation contiennent déjà des constats avec lignes,
  ce qui sert A et B à égalité (la fiche est dans les deux).
- **Requête fixée au champ `chantier:`** : pauvre pour M1 (`evolution`) ; c'est la règle du protocole, appliquée sans correction.
- **Fraîcheur** : sur une copie neuve tout est `confirmé` ; le motif `périmé` ne pouvait pas jouer.

## 6. Conclusion sur la qualité à budget fixé

[INTERPRÉTATION] **À budget égal, le paquet documentaire seul n'apporte pas les informations critiques qui
manquaient à A, et il en perd** quand il remplace des extraits de code : il est borné, traçable et rejouable — les
défauts « non borné » et « opaque » d'A′ sont corrigés — mais il ne corrige pas le défaut principal d'A, la pauvreté,
parce que ce qui manque n'est pas dans son inventaire. Le gain mesurable est faible et limité à la mission
documentaire (M3 : une information de plus, partielle, à 8 000). Le paquet documentaire **complète** les extraits
de code ; il ne les remplace pas.

## 7. Recommandations (propositions à l'auteur)

1. **D-128 volet (a) : pas de bascule en l'état ; bascule à conditions.** [PROPOSITION] (i) garder les extraits AF-86
   (ou un A′ dont les cibles sont coupées au budget) et joindre B **en plus**, pas à la place ; (ii) budget de B à
   **8 000**, le 4 000 perdant des passages utiles (M4 I8) sans rien gagner ; (iii) mesurer de nouveau après
   l'extension de l'inventaire (point 3). Condition de réussite proposée : au moins A sur chaque mission du corpus.
2. **Sous-chantier #3 (LLM local) : pas utile au vu des manques actuels.** [INTERPRÉTATION] aucun manque de B n'est
   dû à une information présente mais mal résumée ; un LLM ne synthétise pas ce que l'inventaire ne contient pas.
   À revoir quand l'inventaire couvrira le code et les autres dépôts, si les paquets deviennent trop gros.
3. **Inventaire** [PROPOSITION] : passages de code (en-têtes de fichiers, signatures, ou extraits désignés `fichier:lignes`
   par la fiche) ; dépôts liés lus en plus (`--archi` existe déjà, ArchiForge manque à M3) ; les `fichier:lignes` cités
   par la fiche comme sélection explicite automatique.
4. **Recherche et assemblage** [PROPOSITION] :
   - requête = `chantier:` + objectif + chemins du périmètre (la requête seule est pauvre, M1) ;
   - références citées par la fiche (`AM-8`, `D-121`, `#5`) incluses d'office, au moins leur en-tête (M3 I5) ;
   - bonus au `project_id` du lot, ou malus aux fiches d'autres projets (M2 à 8 000 : les fiches SC-1, AF-88, AF-67, AF-86 et F-29, d'autres projets, prennent 3 668 jetons, 47 % du paquet) ;
   - remplissage : continuer après un passage qui ne tient pas, au lieu de s'arrêter (`paquet.md`, limite V1) ;
   - A′ (`contexte`) : couper les cibles au budget ; aujourd'hui seuls les voisins sont retirés (M4 : 27 598 jetons).
