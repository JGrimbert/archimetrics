# ADR · Contrats du moteur documentaire (AM-13)

- **Statut** : accepté pour la V1 (lot AM-13, issue JGrimbert/archimetrics#6).
- **Contexte** : cadrage AM-11 (`cadrage.md` § 4.4 et 5.4) ; D-127 : moteur dans `src/documents/` d'ArchiMetrics,
  isolé de `src/metrics`, sans base (cache JSON invalidé par empreinte).
- **Code** : `src/documents/contrats/` (validateurs purs, ESM + JSDoc, sans dépendance).
- **Exemples** : `exemples/` (validés par `test/documents/contrats.test.mjs`).

## 1. Décision

Quatre contrats JSON versionnés, chacun identifié par son champ `schema` :

| Contrat | Rôle | Validateur |
|---|---|---|
| `archi.doc.artifact/1` | identité, provenance, empreinte et fraîcheur d'un artefact publié par un producteur | `validateArtifact` |
| `archi.doc.passage/1` | extrait d'un artefact, référencé jusqu'à la section, aux lignes ou au pointeur JSON | `validatePassage` |
| `archi.doc.search-result/1` | passage trouvé pour une requête, score explicable, fraîcheur | `validateSearchResult` |
| `archi.doc.context-pack/1` | manifeste d'un paquet : mission, budget, inclusions, exclusions, dépassements | `validateContextPack` |

`validate(doc)` aiguille d'après `schema`. Chaque validateur rend `{ ok, errors }`, où une erreur vaut
« chemin : message » (par exemple `pack.budget.measured.measure : « réel » attendu ici, « estimé » reçu`).

### 1.1 Noms

Espace `archi.doc.` : les contrats appartiennent à l'écosystème Archi et non à ArchiMetrics, qui n'est que l'hôte
provisoire du moteur (D-127). Le cadrage proposait `dce.` à titre d'exemple ; `archi.doc.` reprend la proposition de la
fiche. La forme `outil.nom/N` suit la convention d'ArchiMetrics (`archimetrics.metrics/1`).

Les noms de champ sont en anglais `snake_case`, comme `metrics.json`. Les valeurs d'énumération que lit l'auteur
restent en français, comme le demande la fiche : fraîcheur `confirmé | à vérifier | contradictoire`, mesure
`estimé | réel`, raisons d'exclusion `budget | doublon | score | secret | périmé`.

### 1.2 Artefact

Champs obligatoires : `schema`, `artifact_id`, `project_id`, `producer_id`, `artifact_type`, `title`, `location`,
`origin`, `derived_from`, `content_hash`, `size_bytes`, `tokens`, `generated_at` (date ISO 8601 avec fuseau, ou
`null` pour une source non générée), `freshness`.

- **Pas de chemin imposé** : `location` vaut `{ path }` (relatif à la racine du producteur, en `/`, sans `..`) ou
  `{ uri }` (n'importe quel schéma : `archi://`, `https://`…). `artifact_type` est libre et préfixé par le producteur
  (`archimetrics.metrics`, `git.markdown`, `archi.fiche-lot`). Le validateur ne connaît ni `.archimetrics/`, ni la
  structure d'archi : un producteur tiers publie sans rien changer au contrat (test « producteur tiers »).
- **Provenance** : `origin` = `{ repository, commit, version }`, au moins `commit` ou `version` non nul (un relevé
  ArchiMetrics donne le commit analysé et la version de l'outil ; un `.md` suivi donne son commit). `derived_from`
  liste les artefacts dont celui-ci dérive, avec l'empreinte lue : la chaîne remonte jusqu'à la source d'origine sans
  graphe persistant (cadrage § 4.3).
- **Empreinte** : `content_hash` = `sha256:<64 hex>` du contenu tel que lu.

### 1.3 Passage

`artifact_id` et `artifact_hash` (empreinte de l'artefact au moment de l'extraction), `section` (chemin de titres,
vide pour tout le document), `lines` (`[début, fin]`, 1-indexées, ou `null`), `pointer` (pointeur JSON RFC 6901 pour
un artefact JSON, ou `null`), `content_hash` du passage, `tokens`. Le texte n'est pas dans le contrat : un paquet
référence ses passages, ce qui évite de recopier des extraits privés dans un manifeste (cadrage § 5.1, D-034).

### 1.4 Résultat de recherche

`query`, `rank` (≥ 1), `score`, `reasons[]` (`{ criterion, weight, value }`, au moins une : le score est explicable),
`freshness`, `passage` (un `archi.doc.passage/1` complet). Le contrat ne fixe aucun algorithme de recherche.

### 1.5 Paquet de contexte

`engine_version`, `mission` (`project_id`, `lot | null`, `objective | null`), `profile | null`, `budget`,
`included[]` (`passage`, `reason`, `explicit`, `freshness`), `excluded[]` (`passage`, `reason` énuméré),
`overruns[]` (`reason`, `excess`) pour signaler une sélection explicite qui dépasse le budget sans la retirer.

### 1.6 Jetons : estimé ou réel, jamais confondus

Toute quantité de jetons est un objet `{ value, measure, method }`. `measure` (`estimé | réel`) est **obligatoire** ;
`method` dit comment on l'a obtenue (`caractères/4`, `tokeniseur:<nom>`, `usage:<api>`). Dans le budget du paquet,
`estimated` doit être `estimé` et `measured` doit être `réel` ou `null` : un validateur refuse l'un à la place de
l'autre (tests).

### 1.7 Fraîcheur et péremption

- `confirmé` : l'empreinte connue est celle de la source.
- `à vérifier` : l'empreinte a changé ou la source a disparu ; l'artefact ou le passage est périmé.
- `contradictoire` : un signalement (manuel en V1) contredit l'artefact ; une empreinte égale ne l'efface pas.

`observeFreshness(artifact, hash)` et `refreshArtifact` constatent la fraîcheur d'un artefact face à l'empreinte
observée (`refreshArtifact` ajoute `stale: { expected, observed }`). `stalePassages(pack, observed)` et `refreshPack`
font de même pour les passages inclus d'un paquet. Ces fonctions sont pures : la lecture des sources revient à
l'inventaire (lot suivant).

## 2. Compatibilité et évolution

- **Ajout compatible** : un champ facultatif nouveau ne change pas la version. Les validateurs tolèrent les champs
  inconnus (`stale` en est le premier exemple), et un consommateur doit les ignorer.
- **Rupture** : retirer, renommer, rendre obligatoire un champ, changer un type ou restreindre une énumération oblige
  à passer à `/2`. Même règle que `metrics.json`.
- **Énumérations** : ajouter une valeur (raison d'exclusion, fraîcheur) est une rupture pour les consommateurs `/1`,
  qui la refuseraient ; elle passe donc par `/2`, ou par un champ facultatif nouveau.
- **Version inconnue** : `validate` refuse un `schema` qu'il ne connaît pas (`archi.doc.artifact/2` lu par un
  consommateur `/1`) au lieu de le deviner.
- **Transition** : un producteur qui passe à `/2` publie les deux versions le temps que les consommateurs suivent.
- **Portabilité** : `src/documents/contrats/` n'importe que ses propres modules (test d'isolation). Il peut sortir
  d'ArchiMetrics (DC-1 (b)) par simple copie.

## 3. Écarts au cadrage

| Cadrage (§ 4.2, 4.4) | Contrat | Raison |
|---|---|---|
| `freshness` : `à_jour · modifiée · supprimée · inconnue` | `confirmé · à vérifier · contradictoire` | énumération fixée par la fiche AM-13 ; « modifiée » et « supprimée » deviennent `à vérifier` avec `stale.observed` (empreinte ou `null`) |
| `token_estimate` (nombre) | `tokens: { value, measure, method }` | rend le type de mesure obligatoire partout |
| `source: { path · uri, commit, versioned }` | `location` + `origin` + `derived_from` | sépare l'emplacement (propre au producteur) de la provenance |
| `budget.unité` | `method` sur chaque quantité | une unité par quantité, pas par paquet |
| `kind: physique · virtuel`, `par_categorie` | absents | non demandés par la fiche ; ajout facultatif possible sans changer de version |

## 4. Questions ouvertes

1. **Identifiant d'artefact** : forme libre (`producteur:projet:repère` dans les exemples). Faut-il l'imposer, ou
   le dériver de `producer_id` + `location` ?
2. **Fraîcheur fine** : faut-il distinguer « modifiée » de « supprimée » dans l'énumération (`/2`), ou `stale`
   suffit-il aux consommateurs (onglet Documents, #9) ?
3. **Empreinte des passages** : normalisation des fins de ligne (CRLF/LF) avant hachage, à fixer avec l'inventaire
   (#7) pour que deux postes produisent la même empreinte.
4. **Jetons réels** : quel producteur renseigne `budget.measured` (usage rapporté par l'API du modèle, transcriptions
   comme dans AM-12) et à quel moment le manifeste est-il réécrit ?
5. **Schémas JSON** : faut-il publier aussi ces contrats en JSON Schema dans `schemas/` pour les consommateurs non
   JavaScript ? Le validateur de `src/schema.mjs` ne couvre pas les contraintes croisées (`estimé` contre `réel`,
   `commit` ou `version`).
6. **Contradictions** : qui pose `contradictoire`, et où vit la raison du signalement ?
