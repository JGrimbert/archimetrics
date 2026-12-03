# Protocole de la mesure comparée (AM-17) — configuration B, écrit avant toute mesure

Ce fichier est commité **seul et en premier**, avant tout manifeste et tout résultat B (critère 1 de la fiche AM-17).
Il ne contient aucun chiffre mesuré. Base : mesure initiale d'AM-12 (`../../mesure-initiale.md`, § 2 et § 6) ; grille
d'informations critiques : `../corpus.md`, **inchangée** ; outil : `archimetrics paquet` d'AM-16.

## 1. Corpus

Celui d'AM-12, inchangé : M1 AM-8, M2 AM-9, M3 AM-11, M4 AF-94 (`../corpus.md`). Les informations critiques, leur
définition (présente / partielle / manquante) et le critère de réussite par mission sont ceux de `../corpus.md`.

## 2. État des sources par mission

Pour éviter que les clôtures et constats postérieurs ne renseignent le paquet :
- **dépôt du lot** au commit `verification.diff.base` de son run (`archi:runs/<run>.json`) ;
- **archi** au commit où la fiche a été acceptée par l'auteur (antérieur au lancement du lot).

| Mission | Dépôt du lot @ base (run) | archi @ acceptation de la fiche |
|---|---|---|
| M1 AM-8 | ArchiMetrics `a97a48a` (`archimetrics-AM-8-20261127-0808`) | `e30393d` « AM-8 : fiche acceptée » |
| M2 AM-9 | ArchiMetrics `edb6b7d` (`archimetrics-AM-9-20261202-1353`) | `3f9f98a` « dix fiches accordées par l'auteur » (AM-9 incluse) |
| M3 AM-11 | ArchiMetrics `086e7be` (`archimetrics-AM-11-20261202-2359`) | `aa66401` « AM-11 : fiche acceptée » |
| M4 AF-94 | ArchiForge `d42d657` (`archiforge-AF-94-20261202-2305`) | `cdd8562` « AF-94 : fiche acceptée » |

Copies locales dans un dossier temporaire hors du worktree (`<tmp>` = `%TEMP%/am17`) :

```
git clone --no-checkout C:/jgr/<dépôt> <tmp>/<M>-depot   && git -C <tmp>/<M>-depot checkout -q <base>
git clone --no-checkout C:/jgr/archi    <tmp>/<M>-archi   && git -C <tmp>/<M>-archi checkout -q <commit archi>
```

Ni worktree, ni écriture dans les dépôts sources. L'inventaire se fait sur la copie fraîche : aucun cache
`.archimetrics/documents/` n'existe, toutes les sources sont donc `confirmé` au premier passage. Si un état antérieur
est impossible, l'écart est écrit comme limite dans le rapport.

## 3. Outil

ArchiMetrics `main` au départ d'AM-17 (`2898831`, version `0.1.0`), lancé depuis le bac :
`node <bac>/bin/archimetrics.mjs …`. Le même outil sert à `paquet` et à `contexte` (A′).

## 4. Paramètres de `paquet`, fixés d'avance et identiques pour les quatre missions

| Paramètre | Valeur |
|---|---|
| `--requete` | le champ `chantier:` de la fiche, recopié tel quel (au commit archi du § 2) |
| `--lot` | l'identifiant du lot (`AM-8`, `AM-9`, `AM-11`, `AF-94`) |
| `--inclure` | la fiche du lot : `archi:<projet>:lots/<id>` |
| `--max` | défaut (20) |
| `--budget` | **4 000** (ordre de grandeur de A) et **8 000** (défaut d'AM-16) jetons estimés |
| `--root` / `--archi` | `<tmp>/<M>-depot` / `<tmp>/<M>-archi` |
| sorties | `--json` (manifeste gardé) et `--texte` (texte assemblé, pour le relevé) |

Requêtes (champ `chantier:` aux commits du § 2) :
- M1 : `evolution` ;
- M2 : `Plafond de taille des \`CLAUDE.md\` — par fichier (\`docMaxBytes\`) et sur la chaîne racine → dossier (\`docChainBytes\`) (D-121)` ;
- M3 : `Audit de l'existant et cadrage du Document Context Engine — rapport seul, aucune implémentation (JGrimbert/archimetrics#5)` ;
- M4 : `« Autres gestes » complet — tous les gestes du lot, disponibles ou bloqués, chacun avec sa raison en clair ; aucun geste masqué sans explication`.

[INTERPRÉTATION, écrite d'avance] la requête de M1 (`evolution`, nom de chantier de l'époque) est pauvre : c'est la
règle fixée, appliquée sans correction ; son effet est un résultat, pas un écart.

## 5. Configurations, au même budget total T (4 000 ou 8 000)

- **A** : reprise d'AM-12 (`../resultats.md`, § 2 et § 7), **non remesurée** : consignes + fiche + extraits AF-86.
- **B** : paquet d'AM-16 seul, à la place des extraits AF-86, `--budget T`. Le prompt réel serait consignes + B ;
  la fiche y est incluse comme sélection explicite.
- **B+A′** : B plus le paquet de code `archimetrics contexte` limité aux **cibles de code du périmètre** de la fiche
  (celles d'AM-12, `../resultats.md` § 6), comme le prévoit AF-96. Partage du budget total T :
  1. `contexte <cibles> --budget T/2 --json --root <tmp>/<M>-depot` ; coût de A′ = `ceil(caractères du JSON / 4)`
     (règle d'AM-12, le JSON étant ce qui serait joint) ;
  2. `paquet … --budget max(0, T − coût de A′)` ; si A′ coûte plus que T, le paquet garde sa seule sélection explicite
     (budget 0) et le dépassement est noté.
  M3 n'a aucune cible de code : B+A′ = B (noté, non relancé).

## 6. Relevés par mission, configuration et budget

1. Manifeste `archi.doc.context-pack/1` gardé tel quel : `comparee/manifestes/<M>-<config>-<T>.json` ; texte assemblé
   `…​.txt` ; pour B+A′, le JSON de `contexte` `…-contexte-<T>.json` (ou son résumé si trop gros, avec sa taille).
2. Jetons estimés du paquet (`budget.estimated`), inclus, exclus par motif, dépassements (`overruns`).
3. Informations critiques de `../corpus.md` relevées dans **consignes (celles de A, inchangées) + texte assemblé**
   (+ JSON de A′ pour B+A′) : recherche de chaînes puis lecture ; P / p / ✗ selon la définition de `../corpus.md`.
   Les consignes de la session de A comptent : elles restent dans le prompt quand B remplace les extraits AF-86.
4. Critère de réussite par mission, tel qu'écrit dans `../corpus.md`.
5. **Diagnostic** de chaque information partielle ou manquante en B : absente de l'inventaire (code, fichier non suivi,
   autre dépôt), présente mais mal classée (rang au-delà des inclus), exclue (`budget`, `score`, `périmé`, `doublon`),
   ou hors de portée d'un moteur lexical. Vérifié par `archimetrics chercher <requête> --lot <id> --max 50 --json` et
   `archimetrics inventaire --json` sur les mêmes copies.

## 7. Rejouabilité

Pour au moins une mission (M2, les deux budgets) : relancer la même commande `paquet --json` sur une **seconde copie**
fraîche des mêmes commits et comparer les manifestes octet pour octet (`cmp`).

## 8. Interdits rappelés

Aucun LLM, aucune session d'agent, aucune requête réseau ; aucune modification de code, de test, de configuration, ni
des fichiers d'AM-12 ; rien n'est écrit hors de `<tmp>` et de `docs/document-context-engine/` (périmètre de la fiche).
