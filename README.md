# archimetrics

Métriques et garde-fous d'architecture pour les dépôts JS / TS / Vue / Python, et un rapport publié sur une **branche
orpheline** du projet analysé : sa page d'accueil GitHub affiche les chiffres sans qu'aucun commit de robot ne touche
l'historique du code.

- **Tailles** : lignes de code (sans commentaires ni lignes vides) par fichier et par bloc `.vue`, par fonction ; paramètres.
- **Complexité** : cyclomatique (McCabe), cognitive (SonarSource, approchée), imbrication.
- **Couplage et cohésion** : Ca / Ce / instabilité par dossier (R. C. Martin), cohésion des dossiers, fan-in / fan-out,
  matrice entre groupes, cycles d'imports (Tarjan), LCOM4 des classes, injections, exports jamais importés, fichiers sans importeur.
- **Redondances** : clones « au renommage près » (jetons normalisés, empreinte roulante).
- **Organisation** : fichiers par dossier, doc de dossier (par défaut `CLAUDE.md`) — longueur, présence, chemins cités morts.
- **Historique Git** : points chauds (commits × complexité) et couplage temporel (A. Tornhill).
- **Diagrammes Mermaid** : vue d'ensemble, chaque groupe découpé par dossiers, classes (par module Nest s'il y en a),
  composants Vue (qui emploie qui), modèle de données Prisma.
- **Images SVG** pour le README : résumé, évolution, carte du code (treemap), points chauds.

Analyse statique seulement (arbre syntaxique de TypeScript, `@vue/compiler-sfc`, `ast` de Python) : rien n'est exécuté ni
compilé. Python 3.9+ est employé s'il est là (`$ARCHIMETRICS_PYTHON`, `python3`, `python`, `py -3`).

## Dans la CI d'un projet

```yaml
  metriques:
    runs-on: ubuntu-latest
    permissions:
      contents: write          # pour publier sur la branche des rapports
    concurrency:
      group: metriques-${{ github.ref }}
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0       # l'historique complet, pour les points chauds
      - uses: JGrimbert/archimetrics@v1
```

Sur un pull request : relevé, garde-fous, compte rendu dans le résumé du job, rapport en pièce jointe. Sur un push de la
branche par défaut : en plus, le rapport est publié sur la branche `metriques` (créée orpheline au premier passage).

Entrées : `root`, `config`, `branch` (`metriques`), `publish` (`auto` | `true` | `false`), `check` (`true`),
`setup-node` (`true`), `artifact` (`true`).

## Versions : l'étiquette `v1`

La ligne `uses: JGrimbert/archimetrics@v1` ne prend pas la dernière version du code. Elle prend le commit qui porte
l'**étiquette** (le *tag*) `v1`, un marque-page posé sur un commit précis. Sans cette étiquette sur GitHub, le job du
projet échoue : GitHub ne trouve rien à exécuter.

L'intérêt : on travaille sur archimetrics sans casser les projets qui l'emploient. Les nouveaux commits ne déplacent
pas l'étiquette, et les projets gardent la version étiquetée tant qu'on ne l'a pas déplacée.

**Première fois**, après le premier commit poussé :

```
git tag v1              # pose l'étiquette v1 sur le dernier commit (en local)
git push origin v1      # l'envoie sur GitHub (un simple `git push` n'envoie pas les étiquettes)
```

Sur GitHub, le sélecteur de branches a un onglet **Tags** qui doit afficher `v1`.

**Quand une nouvelle version est prête** (tests passés, essayée en local sur un projet) :

```
git tag -f v1           # déplace l'étiquette sur le dernier commit (-f : elle existe déjà, Git refuserait sinon)
git push -f origin v1   # remplace celle de GitHub
```

Seule l'étiquette bouge : l'historique des commits reste le même. Au prochain passage de leur CI, les projets prennent
la nouvelle version.

**Un changement qui casse** l'usage (une option renommée, un format de baseline modifié) : poser plutôt une nouvelle
étiquette `v2`, et passer chaque projet de `@v1` à `@v2` quand il est prêt.

**Sans étiquette** : `uses: JGrimbert/archimetrics@main` prend toujours la dernière version, même inachevée.
C'est plus simple, mais un commit en cours sur archimetrics peut alors faire échouer la CI d'un projet.

## En local, sans rien installer dans le projet

```
git clone https://github.com/JGrimbert/archimetrics && cd archimetrics && npm ci
node bin/archimetrics.mjs all --root ../mon-projet            # rapport dans ../mon-projet/.archimetrics + garde-fous
node bin/archimetrics.mjs check --root ../mon-projet --no-git  # garde-fous seuls
node bin/archimetrics.mjs baseline --root ../mon-projet         # tolérer l'existant (écrit archimetrics.baseline.json)
node bin/archimetrics.mjs readme --root ../mon-projet --write README.md   # pose le bloc des images dans le README
```

(`npx github:JGrimbert/archimetrics all --root .` marche aussi.) Ajouter `.archimetrics/` au `.gitignore` du projet.

## Ce que le projet garde

- `archimetrics.config.json` — seuils et découpage (tout est facultatif) :

```json
{
  "name": "Mon projet",
  "aliases": { "@": "frontend/src" },
  "pythonRoots": ["service"],
  "groups": [{ "name": "front", "path": "frontend" }, { "name": "api", "path": "backend" }],
  "limits": { "fileCodeLines": 400, "functionLines": 60, "params": 5, "cyclomatic": 15, "cognitive": 20,
              "nesting": 5, "filesPerDir": 40, "docMaxLines": 200, "docRequiredFrom": 8, "lcom": null },
  "docName": "CLAUDE.md",
  "docLinksIgnore": ["^HorsDuDepot/"],
  "entries": ["^scripts/"],
  "diagrams": { "depth": 2, "links": [{ "from": "front", "to": "api", "label": "HTTP" }] },
  "publish": { "branch": "metriques", "repo": "proprietaire/depot" }
}
```

### Taille des `CLAUDE.md` : `docMaxBytes` et `docChainBytes`

Claude Code charge le `CLAUDE.md` du dossier où il travaille **et ceux de tous ses dossiers parents**. Deux seuils en
octets, désactivés par défaut (`null`), gardent cette pile courte :

| Seuil | Ce qui est mesuré | Violation (clé, puis champs) | Valeur conseillée |
|---|---|---|---|
| `docMaxBytes` | taille d'un `docName` | chemin du `docName` · `value`, `limit` | 2 048 |
| `docChainBytes` | pour chaque dossier qui a un `docName`, somme des `docName` de la racine jusqu'à lui inclus | chemin du `docName` du dossier · `value`, `limit`, `chain` (chemins de la racine au dossier) | 6 144 |

À poser par projet dans `archimetrics.config.json` :
`"limits": { "docMaxBytes": 2048, "docChainBytes": 6144 }`. Les deux règles suivent le chemin commun (`check`, baseline,
`diff`) : un écart déjà dans la baseline est toléré, un nouveau est ajouté.

Un seuil à `null` désactive sa règle. Sans configuration, archimetrics **découvre** l'essentiel seul (zero config, voir
ci-dessous) : on ne déclare que ce qu'il ne peut pas deviner, ou pour le corriger.

### Découverte zero config

Ce que le projet dit de lui-même est relevé **sans rien exécuter** (`src/discover/`) :

| Quoi | Sources |
|---|---|
| Workspaces (groupes, paquets) | `workspaces` du `package.json` (motifs `*`, `**`, `!` compris), `pnpm-workspace.yaml` ; un paquet dont `main` / `exports` vise `src/index.*` (ou `dist/index.js`) se résout depuis `src/` |
| Alias | `compilerOptions.paths` des `tsconfig*.json` / `jsconfig.json` (avec `baseUrl`, `extends` relatif) ; `resolve.alias` d'un `vite.config.*`, lu comme du texte : seules les formes littérales (`'./src'`, `fileURLToPath(new URL('./src', import.meta.url))`, `path.resolve(__dirname, 'src')`) sont reconnues |
| Racines Python | dossier d'un `pyproject.toml` / `setup.cfg` / `setup.py` (son `src/` en disposition src), parent d'un paquet de premier niveau (`__init__.py`) |
| Points d'entrée | `bin`, `main`, `module`, `exports` et fichiers lancés par `scripts` des `package.json` ; `<script src>` des `index.html` ; routes de Nuxt, Next, SvelteKit (si le framework est une dépendance) ; `.storybook/` ; `*.worker.*` |
| Code généré (écarté des mesures) | dossiers `generated`, `__generated__`, `.nuxt`, `.next`, `.output`, `.svelte-kit` ; `.min.js` ; ligne de commentaire d'en-tête qui commence par `@generated`, `auto-generated`, `Code generated … DO NOT EDIT`, `DO NOT EDIT` |
| Groupes | la config, sinon les workspaces, puis les dossiers de premier niveau qui portent du code source (un dossier de tests seuls n'en est pas un) |

**La déclaration l'emporte toujours** : `aliases` et `packages` se fondent clé par clé (la clé déclarée gagne) ; une liste
`pythonRoots` ou `groups` déclarée remplace la liste découverte ; `entries` s'ajoute aux entrées découvertes.
`"discover": false` coupe la découverte (seuls les workspaces restent détectés).

Chaque élément porte `origine` (**observé** : lu dans un fichier du projet · **inféré** : déduit d'une convention ·
**déclaré** : lu dans `archimetrics.config.json`), `confiance` (0 à 1) et `indices` (d'où il vient). On les lit dans
`metrics.json` : sur chaque groupe, et dans `coupling.resolution` (alias, paquets, racines Python, entrées avec le nombre
de fichiers qu'elles couvrent, code écarté comme généré).

- `archimetrics.baseline.json` — les violations tolérées. Le garde-fou échoue sur une violation **nouvelle** ; en mode
  strict (`strictBaseline`, par défaut), aussi sur une violation tolérée qui a disparu : elle doit sortir de la liste, qui
  ne fait que rétrécir.

## Le relevé `metrics.json` et sa version

`metrics.json` (écrit par `report` / `all`) porte en tête `"schemaVersion": "archimetrics.metrics/1"`. Son schéma (JSON
Schema 2020-12) est publié dans [`schemas/metrics.schema.json`](schemas/metrics.schema.json).

- **Garantis en v1** : `schemaVersion`, `tool`, `name`, `date`, `commit` (chaîne ou `null`), `limits`, `summary` (tous
  ses champs), `violations` (règle → liste de violations, dont seul `key` est garanti), `groups` (`name`, `path`,
  `files`, `codeLines`, `functions`, `complexity` ; `origine`, `confiance`, `indices` facultatifs), `check` (objet ou `null`).
- **Décrits, non garantis en v1** : `files`, `sizes`, `functions`, `organisation`, `coupling`, `duplication`, `history`,
  `warnings`, `durationMs`, `baselinePath`, et les champs `value` / `limit` / `detail` d'une violation.

**Règle de compatibilité.** Ajouter un champ facultatif ne change pas la version. Retirer, renommer ou changer le type
d'un champ garanti oblige à passer à `archimetrics.metrics/2`. Cette version du format et l'étiquette `v1` de l'Action
sont deux choses distinctes : l'une ne suit pas l'autre.

## Comparer deux relevés : `archimetrics diff`

```
node bin/archimetrics.mjs diff avant/metrics.json apres/metrics.json --out /tmp/diff
node bin/archimetrics.mjs diff --base main --root ../mon-projet --out /tmp/diff               # main → arbre de travail
node bin/archimetrics.mjs diff --base 1a2b3c4 --head 5d6e7f8 --root ../mon-projet --out /tmp/diff  # entre deux commits
```

Écrit `metrics-diff.json` (`"schemaVersion": "archimetrics.metrics-diff/1"`, schéma
[`schemas/metrics-diff.schema.json`](schemas/metrics-diff.schema.json)) et `metrics-diff.md` (par défaut dans
`<root>/.archimetrics/diff`) : l'écart de chaque champ de `summary`, les violations ajoutées et résorbées par règle (par
clé), l'écart par groupe, les fichiers apparus et disparus quand les deux relevés ont leur inventaire `files`. Le code
de sortie est 0 : le diff informe, `check` juge.

- **`--base <ref>`** analyse une révision **sans toucher au dépôt** : `git archive` de la révision vers un dossier
  temporaire du système, analyse sans Git (ni points chauds), dossier supprimé à la fin. Ni `checkout`, ni `stash`, ni
  `worktree` : archimetrics ne lance que des commandes Git de lecture (`src/git.mjs` refuse les autres). Sans `--head`,
  l'autre côté est l'arbre de travail (fichiers suivis ou non ignorés). Chaque côté est mesuré avec **sa** configuration
  (`archimetrics.config.json` de la révision, ou les valeurs par défaut et la découverte si elle n'en a pas), sauf avec `--config <f>`,
  qui impose la même aux deux côtés (utile pour une révision antérieure à la config) ; la mesure est toujours faite par
  la version courante d'archimetrics. Quand les deux configurations déclarées diffèrent (ou qu'un côté n'en a pas), le
  diff **avertit** (dans la console, `metrics-diff.json` et `metrics-diff.md`) et nomme les clés en cause (D-020). Les deux relevés comparés sont écrits à côté (`avant.json`, `apres.json`). Un fichier marqué `export-ignore` dans `.gitattributes` n'est pas extrait.
- Un relevé **sans `schemaVersion`** (antérieur à v1, par exemple sur une branche `metriques` déjà publiée) est lu comme
  « pré-v1 », avec un avertissement, s'il a au moins `summary` et `violations` ; sinon, l'erreur le dit.

## Paquet de contexte d'une tâche : `archimetrics contexte`

```
node bin/archimetrics.mjs contexte src/graph.mjs --root ../mon-projet               # une cible par chemin
node bin/archimetrics.mjs contexte analyzeScript src/files.mjs#listAll --profondeur 2 --budget 6000
node bin/archimetrics.mjs contexte src/graph.mjs --json > paquet.json
```

Le paquet minimal d'une tâche, pour qu'une session parte de lui au lieu d'explorer le dépôt. Lecture seule, sans LLM.

- **Cibles** (une ou plusieurs) : un chemin (relatif à `--root` ou absolu), `fichier#nom`, ou un nom exporté seul. Un nom
  exporté par plusieurs fichiers (les ré-exports mis à part) est **refusé** : la sortie d'erreur nomme chaque
  `fichier#nom` candidat, code de sortie 2 (de même pour une cible inconnue). Une cible fichier est rendue **en entier** ;
  une cible symbole, de sa JSDoc (ou de son commentaire) à la fin de sa déclaration.
- **Voisins** : les fichiers du projet importés par une cible et ceux qui l'importent (pour une cible symbole, seuls les
  importeurs de ce symbole ou du module entier), jusqu'à `--profondeur <n>` (1 par défaut), **réduits à leurs exports** :
  signature (paramètres tels qu'écrits, type de retour quand il est écrit) et JSDoc, ou à défaut le commentaire `//`
  qui précède l'export. Les fichiers de test n'y figurent pas.
- **Tests associés** : les fichiers de test qui importent une cible (chemins).
- **Jetons** : estimation à 4 caractères par jeton, par section (`cibles`, `voisins`, `tests`) et au total.
- **`--budget <jetons>`** : si le total le dépasse, les voisins les plus lointains sont retirés les premiers (à distance
  égale, le plus gros d'abord) jusqu'à tenir ; la sortie dit où elle a coupé (distance gardée, voisins retirés). Si les
  cibles seules dépassent encore le budget (AM-19), leur corps est **réduit aux signatures** (exports, JSDoc), puis
  **tronqué** (premières lignes gardées, `… (n ligne(s) coupée(s))`), en commençant par la dernière cible, jusqu'à
  tenir ; le titre de la cible le dit (`— réduite aux signatures (budget)`, `— tronquée (budget)`) et `coupe.cibles`
  décrit la coupe. Si même les en-têtes des cibles et la liste des tests dépassent, la sortie le dit (`tenu: false`).
  Sans `--budget`, la sortie est inchangée.

Sortie Markdown par défaut. **`--json`** rend un objet `"schemaVersion": "archimetrics.contexte/1"`, stable (aucune
date, clés et ordre fixes : voisins par distance puis chemin, tests par chemin) :

| Champ | Contenu |
|---|---|
| `schemaVersion`, `tool` | `"archimetrics.contexte/1"`, `"archimetrics"` |
| `profondeur`, `budget` | les options reçues (`budget` : `null` sans budget) |
| `cibles[]` | `chemin`, `symbole` (`null` pour un fichier), `lignes` (`[début, fin]`), `texte`, `jetons` |
| `voisins[]` | `chemin`, `distance`, `relation` (`["importé"]`, `["importeur"]` ou les deux), `exports[]` (`nom`, `genre`, `signature`, `jsdoc`, `commentaire`), `jetons` |
| `tests[]` | `chemin` |
| `coupe` | `null`, ou `{ budget, retires: [{ chemin, distance, jetons }], profondeurGardee, tenu, cibles }` ; `cibles` (AM-19) : `null`, ou `{ reduites: [{ chemin, symbole, reduction, jetonsRetires }], jetonsRetires }` (`reduction` : `signatures` ou `tronquée`) |
| `jetons` | `{ cibles, voisins, tests, total }` |
| `avertissements` | analyses en échec parmi les fichiers du paquet |

Sur une cible refusée, `--json` rend `{ schemaVersion, tool, erreurs: [texte] }` (code 2). `genre` vaut `function`,
`class`, `const`, `let`, `var`, `interface`, `type`, `enum`, `reexport`, `default`, ou `export` (fichier Python ou Vue :
noms seuls). Même règle de compatibilité que `metrics.json`.

## `CLAUDE.md` généré : `archimetrics claude-md`

```
node bin/archimetrics.mjs claude-md src/analyze                # imprime le bloc calculé du dossier
node bin/archimetrics.mjs claude-md src/analyze --ecrire       # le pose dans src/analyze/CLAUDE.md
```

La partie calculée du `CLAUDE.md` d'un dossier : ses fichiers de code directs, le rôle de chacun (première phrase de son
commentaire d'en-tête), ses exports, ce qu'il importe (fichiers du projet, paquets) et qui l'importe. Le bloc est posé
entre `<!-- archimetrics:debut -->` et `<!-- archimetrics:fin -->` ; le texte écrit à la main hors des balises est
gardé tel quel (sans balises, le bloc est ajouté à la fin). Aucune date : deux passages sur le même code rendent un
fichier identique. **Sans `--ecrire`, rien n'est écrit.** Le dossier est relatif à `--root` s'il est donné, sinon au
dossier courant ; la racine est `--root`, sinon le dépôt Git qui contient le dossier.

## Inventaire documentaire : `archimetrics inventaire`

```
node bin/archimetrics.mjs inventaire                          # résumé par producteur et par fraîcheur
node bin/archimetrics.mjs inventaire --archi ../archi --json  # avec fiches et décisions d'archi, liste JSON
node bin/archimetrics.mjs inventaire --depot ../archiforge    # avec un dépôt lié, lu sans écriture
```

Liste les artefacts documentaires au contrat `archi.doc.artifact/1` de trois producteurs : `git` (fichiers `.md`
suivis par Git, `git.markdown`, et fichiers de code suivis `.js` `.mjs` `.cjs` `.ts` `.vue` `.svelte` `.py`, `git.code` ;
fichier de plus de 256 Ko ou à ligne de plus de 1 000 caractères écarté et signalé), `archimetrics` (relevés déjà écrits dans `.archimetrics/`) et `archi` (fiches `lots/*.md` et
décisions d'un référentiel passé par `--archi`). Empreinte `sha256` après normalisation des fins de ligne ; un fichier
modifié, supprimé ou illisible depuis le passage précédent passe `à vérifier`, sans être retiré. Sans LLM, sans réseau,
sans base : seule écriture, le cache `.archimetrics/documents/inventaire.json`. `--depot <dossier>` (répétable, aussi
sur `chercher` et `paquet`) lit un dépôt lié comme la racine, avec son propre `project_id`, sans y rien écrire ; un
dossier hors Git est signalé. Volumes, détails et limites :
[`docs/document-context-engine/inventaire.md`](docs/document-context-engine/inventaire.md).

## Recherche de passages : `archimetrics chercher`

```
node bin/archimetrics.mjs chercher "fraîcheur empreinte AM-14"            # liste lisible, 10 résultats
node bin/archimetrics.mjs chercher D-127 --archi ../archi --lot AM-15 --json --max 5
node bin/archimetrics.mjs chercher --archi ../archi --lot AM-19                # requête dérivée de la fiche
```

Découpe les artefacts de l'inventaire en passages `archi.doc.passage/1` (sections Markdown par titres, lignes
1-indexées, sections longues bornées ; relevés JSON par pointeur ; code par en-tête puis une déclaration de premier
niveau par passage, nom déclaré en section, `.vue` / `.svelte` par blocs) et les classe pour la requête : BM25 en JavaScript
pur sur le titre (poids 3), le chemin de titres (2), le chemin du fichier (1,5) et le texte (1), références explicites
`D-xxx`, `AM-15`, `#n` (4), bonus du lot visé (2), bonus du projet de la fiche du lot (2, AM-19). Avec `--lot`, la
requête est dérivée de la fiche (chantier, objectif, chemins du périmètre), la requête donnée s'y ajoute. Le score est la somme de ses raisons, affichées ; égalités départagées
par l'identifiant, doublons fusionnés, fraîcheur de la source reportée. Sans LLM, sans réseau, sans base, sans écriture.
Critères, existant repris (lolve-cartography, Claudicator, cockpit) et limites :
[`docs/document-context-engine/recherche.md`](docs/document-context-engine/recherche.md).

## Paquet de contexte budgété : `archimetrics paquet`

```
node bin/archimetrics.mjs paquet --requete "budget jetons" --lot AM-16 --budget 4000          # résumé
node bin/archimetrics.mjs paquet --requete D-127 --archi ../archi --inclure archi:archimetrics:lots/AM-16 --texte
node bin/archimetrics.mjs paquet --archi ../archi --lot AM-19 --budget 8000                  # piloté par la fiche
```

Assemble pour une mission un paquet au contrat `archi.doc.context-pack/1` : les passages choisis par `--inclure`
d'abord, gardés même au-delà du budget (chaque dépassement est un `overrun`), puis, avec `--lot` (AM-19), les
références citées par la fiche (lots, décisions, chemins), puis les résultats de `chercher` par rang ; un passage qui
ne tient pas est exclu pour `budget` et le remplissage continue avec les suivants. Chaque passage écarté a son motif (`doublon`, `périmé`, `score`, `budget`). Jetons estimés
`caractères/4`, `measured` à `null`. Résumé, manifeste (`--json`) ou texte assemblé avec `document:lignes` (`--texte`).
Sans LLM, sans réseau, sans base, sans écriture. Règles et limites :
[`docs/document-context-engine/paquet.md`](docs/document-context-engine/paquet.md).

## Synthèse d'idées voisines : `archimetrics idees-synthese`

```
archi idee rassembler <id> --json | node bin/archimetrics.mjs idees-synthese - --json   # avis sur un dossier
node bin/archimetrics.mjs idees-synthese dossier.json --model qwen3:4b-instruct-2507-q4_K_M
node bin/archimetrics.mjs idees-synthese --banc test/fixtures/idees/                   # banc sur les doublons connus
```

Lit un dossier `archi.idee-dossier/1` (`archi idee rassembler`, F-36) et demande au LLM local (Ollama, D-007) quelles
voisines parlent du même sujet que le pivot, et un texte fusionné prêt à corriger : sortie
[`archimetrics.idees-synthese/1`](schemas/idees-synthese.md). Un id ou un ancrage absent du dossier rejette la réponse
(réessai, puis `invalide`) ; Ollama absent ou délai dépassé : `indisponible`. Code 3 dans ces deux cas, jamais de repli
distant (`--allow-remote` refusé). Avis non bloquant. Détails et banc : [`docs/idees-synthese.md`](docs/idees-synthese.md).

## Liens proposés par le LLM local : `archimetrics usages-concernes`

```
node bin/archimetrics.mjs usages-concernes entree.json --json        # entrée archiforge.liens-locaux/1 (ou - : entrée standard)
node bin/archimetrics.mjs usages-concernes --banc test/fixtures/usages/   # banc sur des cas réels d'archi
```

D'une idée vers ses cas d'usage, d'un cas d'usage vers ses idées et ses lots (D-156 (a), appelé par ArchiForge dans
AF-133) : le LLM local (Ollama, D-007) rend les candidats concernés, 10 au plus, chacun avec sa raison
([`archimetrics.usages-concernes/1`](schemas/usages-concernes.md)). Entrée refusée (sens inconnu, sorte hors du sens,
ref en double, 0 ou plus de 200 candidats, résumé de plus de 300 caractères) : code 2. Ref inventée ou en double dans la
réponse : réessai, puis `invalide` ; Ollama absent : `indisponible` ; code 3 dans ces deux cas, jamais de repli distant
(`--allow-remote` refusé). Détails, limites et banc : [`docs/usages-concernes.md`](docs/usages-concernes.md).

## Limites connues

- Complexité cognitive approchée : ni sauts étiquetés ni récursion ; une fonction imbriquée est mesurée à part.
- Une fonction est repérée par son nom : la renommer la fait sortir puis entrer dans la baseline.
- Exports morts et fichiers sans importeur sont indicatifs : un import calculé, un point d'entrée inconnu y échappent.
- Découverte : un `vite.config` n'est pas exécuté (un alias calculé n'est pas vu) ; les `paths` de plusieurs `tsconfig` sont
  fondus en un seul jeu d'alias pour tout le dépôt (un même alias vers deux dossiers : le plus sûr gagne, l'autre est noté) ;
  un `extends` vers un paquet npm n'est pas suivi ; les fichiers `.svelte` ne sont pas analysés.
- Les images du README sont lues sur `raw.githubusercontent.com` : un dépôt privé ne les montre qu'aux comptes qui y ont accès.

## Développement

```
npm ci
npm test          # node --test
npm run self      # l'outil passé sur lui-même
```

Licence MIT.
