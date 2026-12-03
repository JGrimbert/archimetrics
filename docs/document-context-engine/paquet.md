# Paquet de contexte budgété (AM-16, AM-18)

Le paquet rassemble, pour une mission, les passages qui tiennent dans un budget de jetons, dit ce qu'il garde, ce qu'il
écarte et pourquoi, et **ne retire jamais en silence ce que l'auteur a choisi**. Il s'appuie sur l'inventaire d'AM-14
([`inventaire.md`](inventaire.md)), les passages et la recherche d'AM-15 ([`recherche.md`](recherche.md)) et produit un
manifeste au contrat `archi.doc.context-pack/1` d'AM-13 ([`adr-contrats.md`](adr-contrats.md)). Sans LLM, sans réseau,
sans base, sans écriture. Code : `src/documents/paquet/` ; tests : `test/documents/paquet*.test.mjs`.

```
archimetrics paquet --requete <q> [--lot <id>] [--inclure <id,…>] [--budget n] [--max n] [--objectif t]
                    [--archi <dossier>] [--depot <dossier>]… [--root .] [--json | --texte]
```

`--depot` (répétable, AM-18) ajoute à l'inventaire les dépôts liés, lus sans écriture, chacun avec son `project_id`
([`inventaire.md`](inventaire.md)) : leurs passages (Markdown, code) concourent comme les autres ; un passage d'un dépôt
lié se sélectionne par `--inclure git:<projet>:<chemin>`. La mission garde le `project_id` du `--root`. Les poids du
classement et les règles d'assemblage ne changent pas.

| Sortie | Contenu |
|---|---|
| (défaut) | résumé : inclus et exclus (par motif), budget estimé / limite, une ligne par passage inclus (`document:lignes`, jetons, raison, ⚠ si non confirmé), dépassements, sélection introuvable, sources non relues |
| `--json` | le manifeste `archi.doc.context-pack/1` seul |
| `--texte` | le texte assemblé : un en-tête (mission, budget) puis, par passage inclus, `## document:lignes — § titres`, la raison et l'extrait recopié |

Code de sortie : 2 sans requête ni sélection (ou entier invalide), 1 si le manifeste échoue à `validateContextPack` ou
si un identifiant de `--inclure` ne désigne rien, 0 sinon. Avec `--json` ou `--texte`, les avertissements vont sur la
sortie d'erreur. `--budget` vaut 8000, `--max` 20. Il faut une requête, une sélection, ou les deux.

## Entrées

- **Mission** : `project_id` (nom du `package.json` de `--root`, sinon son dossier), `lot` (`--lot`), `objective`
  (`--objectif`, sinon `null`). `profile` vaut `lot` avec `--lot`, sinon `null`.
- **Requête** (`--requete`) : passée telle quelle au classement d'AM-15 ; `--lot` y ajoute son bonus.
- **Sélection explicite** (`--inclure a,b,…`), un identifiant par élément :
  - `artifact_id` : tous les passages de l'artefact (ex. `archi:archimetrics:lots/AM-16`) ;
  - `artifact_id:début-fin` ou `artifact_id:ligne` : les passages qui recoupent ces lignes ;
  - `artifact_id#pointeur` : le passage JSON de ce pointeur exact (ex. `archimetrics:archimetrics:.archimetrics/metrics.json#/summary`).
  Un identifiant qui ne désigne aucun passage est signalé (« sélection introuvable », code 1) : jamais ignoré.
- **Budget** (`--budget`) : limite en jetons estimés.

## Assemblage

1. **Passages explicites d'abord**, dans l'ordre de `--inclure` puis du document ; un passage désigné deux fois n'est
   pris qu'une fois. Tous sont inclus (`explicit: true`, raison `sélection explicite (<id>)`), **même au-delà du
   budget** : chaque passage qui fait franchir la limite produit un `overrun` (`excess` = sa part au-delà de la limite,
   en jetons estimés) ; la somme des `excess` égale l'excès total. Un passage explicite de même `content_hash` qu'un
   passage déjà gardé est exclu pour `doublon` (motivé, pas silencieux). Une source non confirmée reste incluse avec
   sa fraîcheur (`à vérifier`, signalée par ⚠ dans le résumé et le texte).
2. **Puis les résultats de la recherche** d'AM-15 sur les autres passages, par rang. Pour chacun, dans cet ordre :

| Motif d'exclusion | Condition |
|---|---|
| `doublon` | même `content_hash` qu'un passage déjà inclus ; les passages fusionnés par la recherche (`duplicates`) sont aussi listés ici |
| `périmé` | fraîcheur de la source autre que `confirmé` |
| `score` | rang au-delà de `--max` |
| `budget` | le passage ne tient plus dans le budget restant ; dès qu'un résultat ne tient pas, tous les suivants (non exclus pour un autre motif) sont exclus pour `budget` |

   Un résultat retenu porte la raison `résultat de recherche n° <rang> (score <score>)`, `explicit: false`.
   Le motif `secret` du contrat n'est pas produit ici (aucune détection de secret dans ce lot).
3. **Manifeste** : `schema`, `engine_version` (`archimetrics-documents <version du package.json>`), `mission`,
   `profile`, `budget`, `included`, `excluded`, `overruns`. Les passages y sont des références sans texte
   (`archi.doc.passage/1`) : document, `section`, `lines` ou `pointer`, `artifact_hash`, `content_hash`, `tokens`.

Les passages sans aucune raison de classement ne sont ni inclus ni exclus : ils ne répondent pas à la requête.

## Jetons

Estimation `caractères/4` après normalisation des fins de ligne (celle d'AM-14) : chaque quantité porte
`measure: "estimé"` et `method: "caractères/4"`, passages, `budget.estimated` (somme des passages inclus) et `excess`
compris. **`budget.measured` reste `null`** : aucun jeton réel n'est connu à l'assemblage ; seul un consommateur qui
a envoyé le paquet à un modèle peut le renseigner (`measure: "réel"`).

## Déterminisme et traçabilité

- Mêmes entrées et mêmes sources → même manifeste, octet pour octet, quel que soit l'ordre de lecture des passages :
  pas d'horloge, pas d'aléa ; le classement d'AM-15 départage ses égalités par l'identifiant du passage.
- Chaque extrait inclus remonte à son document et à ses lignes (`document:lignes`, ou `document#pointeur`) ; le texte
  assemblé est exactement l'extrait de ces lignes dans la source relue.
- Le texte des documents est recopié, jamais interprété comme une consigne.

API : `buildPack({ root, archi, query, lot, objective, explicit, budget, max })` → `{ pack, texts, missing, unread }` ;
`assemble({ mission, query, entries, explicit, budget, max, profile, engineVersion })`, pur, sur des passages déjà
lus ; `renderPack(pack, texts)`, `summarizePack(pack, notes)`, `selectExplicit(ids, entries)`.

## Limites de la V1

- Remplissage strict par rang : un gros passage bien classé qui ne tient pas arrête le remplissage, même si des
  passages plus courts, moins bien classés, tiendraient encore (choix lisible : « par rang tant que le budget tient »).
- Le seuil `score` est un rang (`--max`), pas un score minimal ni relatif.
- Les jetons sont estimés ; l'écart à un tokeniseur réel n'est pas mesuré ici.
- La sélection explicite ne connaît que les passages de l'inventaire : un fichier non suivi par Git n'est pas sélectionnable.
- Le paquet n'est pas écrit sur disque ; un appelant peut garder le manifeste (`--json`) et le revérifier plus tard avec
  `refreshPack` (AM-13).
