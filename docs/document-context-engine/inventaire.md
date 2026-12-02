# Inventaire documentaire (AM-14)

L'inventaire publie, pour un dépôt, la liste des artefacts documentaires au contrat `archi.doc.artifact/1` (AM-13,
[`adr-contrats.md`](adr-contrats.md)) et dit lesquels sont périmés. Il est déterministe : sans LLM, sans réseau, sans
base de données (D-127). Code : `src/documents/inventaire/` ; tests : `test/documents/inventaire*.test.mjs`.

```
archimetrics inventaire [--root .] [--archi <dossier>] [--json]
```

Sans `--json` : un résumé par producteur et par fraîcheur, puis chaque artefact non confirmé et chaque signalement.
Avec `--json` : `{ "artifacts": [...], "warnings": [...], "invalid": [...] }`, artefacts triés par `artifact_id`.
Chaque artefact passe `validateArtifact` ; `invalid` liste ceux qui échoueraient (code de sortie 1 s'il n'est pas vide).

## Producteurs pris en charge

| `producer_id` | Source | `artifact_type` | `location` | `project_id` |
|---|---|---|---|---|
| `git` | `.md` suivis (`git ls-files -z -- '*.md'`) | `git.markdown` | `{ path }` | `name` du `package.json`, sinon le nom du dossier |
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
- Pas de découpage en passages (sections), pas d'index de contenu, pas de recherche : lots suivants.
- `derived_from` reste vide : aucun lien de dérivation n'est encore déduit.
- `contradictoire` n'est jamais posé par l'inventaire (question ouverte 6 de l'ADR).
- Seuls les `.md` sont lus côté Git ; un `.md` non suivi (brouillon) n'est pas inventorié.
- Côté relevés, seul le premier niveau de `.archimetrics/` est lu (ni `svg/`, ni `uml/`, ni `documents/`).
- Côté archi, les fiches sans en-tête `id:` (pages de critères) et les autres documents (`docs/`, études) sont ignorés ;
  le registre des décisions est découpé sur les titres `### D-xxx — …`.
- Le chemin du dossier de relevés est fixe (`.archimetrics/`), même si `--out` en a choisi un autre.
