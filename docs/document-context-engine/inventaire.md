# Inventaire documentaire (AM-14, AM-18)

L'inventaire publie, pour un dépôt, la liste des artefacts documentaires au contrat `archi.doc.artifact/1` (AM-13,
[`adr-contrats.md`](adr-contrats.md)) et dit lesquels sont périmés. Il est déterministe : sans LLM, sans réseau, sans
base de données (D-127). Code : `src/documents/inventaire/` ; tests : `test/documents/inventaire*.test.mjs`.

```
archimetrics inventaire [--root .] [--archi <dossier>] [--depot <dossier>]… [--json]
```

Sans `--json` : un résumé par producteur et par fraîcheur, puis chaque artefact non confirmé et chaque signalement.
Avec `--json` : `{ "artifacts": [...], "warnings": [...], "invalid": [...] }`, artefacts triés par `artifact_id`.
Chaque artefact passe `validateArtifact` ; `invalid` liste ceux qui échoueraient (code de sortie 1 s'il n'est pas vide).

## Producteurs pris en charge

| `producer_id` | Source | `artifact_type` | `location` | `project_id` |
|---|---|---|---|---|
| `git` | `.md` suivis (`git ls-files -z -- '*.md'`) | `git.markdown` | `{ path }` | `name` du `package.json`, sinon le nom du dossier |
| `git` | fichiers de code suivis `.js`, `.mjs`, `.cjs`, `.ts`, `.vue`, `.svelte`, `.py`, tests compris (AM-18) | `git.code` | `{ path }` | idem |
| `archimetrics` | fichiers `.json` et `.md` du premier niveau de `.archimetrics/` | `archimetrics.<nom>` (JSON), `archimetrics.page` (Markdown) | `{ path }` | idem |
| `archi` | fiches `lots/*.md` à en-tête `id:` | `archi.fiche-lot` | `{ uri: "archi://lots/<id>" }` | champ `projet:` de la fiche |
| `archi` | sections `### D-xxx — titre` de `ARCHI_DECISIONS.md` | `archi.decision` | `{ uri: "archi://decisions/<id>" }` | `archi` |

- **Identifiant** : `<producer_id>:<project_id>:<repère>`, le repère étant le chemin, ou l'URI sans son schéma
  (`archi:archimetrics:lots/AM-13`). Réponse proposée à la question ouverte 1 de l'ADR, à confirmer par l'auteur.
- **Empreinte** : `sha256` du texte UTF-8 après normalisation des fins de ligne (CRLF et CR → LF) ; un même contenu
  donne la même empreinte sous Windows et sous Linux (question ouverte 3). `size_bytes` compte les octets lus.
- **Jetons** : estimés, `caractères/4` sur le texte normalisé, `measure: "estimé"`.
- **Provenance** : `origin.commit` = `HEAD` du dépôt lu (pour un relevé, le `commit` qu'il déclare) ; `repository` =
  `propriétaire/dépôt` lu dans `remote.origin.url` (lecture de configuration, aucun accès réseau), sinon le nom du
  dossier. Hors dépôt Git, `version` vaut `arbre de travail non versionné` (le contrat exige `commit` ou `version`).
  `generated_at` : la `date` d'un relevé JSON, sinon `null`.
- Git n'est appelé qu'en lecture, par `src/git.mjs` (sous-commandes `ls-files`, `rev-parse`, `remote get-url`).
  Rien n'est importé de `src/metrics` : les relevés sont lus comme des fichiers.

## Code suivi : producteur `git`, type `git.code` (AM-18)

Même producteur que les `.md` (`producer_id: git`), type préfixé `git.code` : aucun changement de contrat. Le titre
est le chemin du fichier. Sont **écartés et signalés** (`reason: "écarté"`, jamais en silence) : un fichier de plus de
256 Ko (taille lue avant le contenu), un fichier dont une ligne dépasse 1 000 caractères (minifié ou généré ; le détail
donne le numéro de la ligne). Un fichier non suivi (brouillon) n'est pas inventorié. Le découpage en passages par
déclaration est décrit dans [`recherche.md`](recherche.md).

## Dépôts liés : `--depot <dossier>` (AM-18)

Option répétable, aussi sur `chercher` et `paquet`. Chaque dépôt lié est lu comme `--root` (Markdown et code suivis,
relevés `.archimetrics/`), avec son propre `project_id` (`name` du `package.json`, sinon le nom du dossier) :
`git:archiforge:src/cockpit/index-archi.js`. **Rien n'est écrit dans un dépôt lié** : le cache reste
`.archimetrics/documents/inventaire.json` du `--root`, où les artefacts de chaque dépôt forment une entrée distincte
(par `project_id`) ; un passage sans `--depot` laisse les entrées des dépôts liés en cache, ni listées ni périmées.

- Un dossier lié qui n'est pas un dépôt Git est **signalé** (`git <projet>:. : illisible (pas un dépôt Git : …)`),
  pas ignoré ; ses relevés `.archimetrics/` éventuels restent lus.
- Les signalements d'un dépôt lié sont préfixés de son `project_id` (`archiforge:test/x.js`).
- Un dépôt lié de même `project_id` que la racine ou qu'un dépôt déjà donné est écarté et signalé (`en double`).
- `runInventory` rend `roots` (`project_id` → dossier), qui sert à relire les sources de chaque dépôt.

Sans `--depot`, la sortie ne change, par rapport à AM-14, que par l'ajout des artefacts `git.code` du `--root`.

## Volumes relevés (AM-18, 2026-12-03)

Relevés sur le bac du lot (16 cœurs, Node 24), sans seuil fixé d'avance ; `chercher` lancé trois fois sur la requête
« inventaire passages dépôt lié fraîcheur », inventaire et passages compris (script :
`node volumes.mjs <bac> <archi> <archiforge>`, hors dépôt).

| Configuration | Artefacts | dont `git.code` | Passages | dont code | Écartés | `chercher` |
|---|--:|--:|--:|--:|---|---|
| ArchiMetrics seul | 140 | 113 | 1 169 | 993 | aucun | 247 – 269 ms |
| ArchiMetrics + `--archi` archi + `--depot` ArchiForge | 864 | 393 (113 + 280) | 6 529 | 4 466 | `archiforge:test/cockpit-ui.test.js` (ligne longue) | 1 751 – 2 017 ms |

Le code représente environ 85 % des passages d'ArchiMetrics seul et 68 % avec les dépôts liés.

## Fraîcheur

Le cache `.archimetrics/documents/inventaire.json` (ignoré par Git avec `.archimetrics/`) garde les artefacts du
passage précédent. C'est la seule écriture de l'inventaire ; rien n'est écrit dans le référentiel archi.

| Constat au passage suivant | Artefact |
|---|---|
| même empreinte | `confirmé` (une contradiction déjà posée reste `contradictoire`), `stale: null` |
| empreinte différente | `à vérifier`, `stale: { expected: <ancienne>, observed: <nouvelle> }`, champs à jour |
| fichier disparu | reste listé, `à vérifier`, `stale.observed: null` (signalement `absent` si Git le suit encore) |
| fichier ou source illisible | reste listé, `à vérifier`, `stale.observed: null`, signalement `illisible` |
| producteur non lancé (pas de `--archi`) | ses artefacts restent en cache tels quels, ni listés ni périmés |

La fraîcheur s'obtient par `refreshArtifact` (AM-13). Un artefact jamais vu est `confirmé` ; un cache absent ou
corrompu vaut un premier passage. Deux passages sur des sources inchangées rendent une sortie identique, octet pour
octet, et le même cache.

## Limites de la V1

- La fraîcheur compare au **passage précédent**, pas à une référence validée : un fichier modifié est `à vérifier`
  une fois, puis `confirmé` au passage suivant si son contenu n'a plus bougé. Un fichier supprimé reste `à vérifier`
  tant qu'il manque, sans limite de durée.
- Passages et recherche : [`recherche.md`](recherche.md) (AM-15, AM-18).
- `derived_from` reste vide : aucun lien de dérivation n'est encore déduit.
- `contradictoire` n'est jamais posé par l'inventaire (question ouverte 6 de l'ADR).
- Côté Git, seuls les `.md` et les extensions de code listées sont lus ; un fichier non suivi n'est pas inventorié.
- Le seuil de ligne longue (1 000 caractères) peut écarter un fichier écrit à la main (chaîne ou tableau sur une ligne).
- Côté relevés, seul le premier niveau de `.archimetrics/` est lu (ni `svg/`, ni `uml/`, ni `documents/`).
- Côté archi, les fiches sans en-tête `id:` (pages de critères) et les autres documents (`docs/`, études) sont ignorés ;
  le registre des décisions est découpé sur les titres `### D-xxx — …`.
- Le chemin du dossier de relevés est fixe (`.archimetrics/`), même si `--out` en a choisi un autre.
