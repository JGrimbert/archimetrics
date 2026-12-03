# Paquet de contexte budgété (AM-16, AM-18, AM-19)

Le paquet rassemble, pour une mission, les passages qui tiennent dans un budget de jetons, dit ce qu'il garde, ce qu'il
écarte et pourquoi, et **ne retire jamais en silence ce que l'auteur a choisi**. Il s'appuie sur l'inventaire d'AM-14
([`inventaire.md`](inventaire.md)), les passages et la recherche d'AM-15 ([`recherche.md`](recherche.md)) et produit un
manifeste au contrat `archi.doc.context-pack/1` d'AM-13 ([`adr-contrats.md`](adr-contrats.md)). Sans LLM, sans réseau,
sans base, sans écriture. Code : `src/documents/paquet/` ; tests : `test/documents/paquet*.test.mjs`.

```
archimetrics paquet [--requete <q>] [--lot <id>] [--inclure <id,…>] [--budget n] [--max n] [--objectif t]
                    [--archi <dossier>] [--depot <dossier>]… [--root .] [--json | --texte]
```

`--depot` (répétable, AM-18) ajoute à l'inventaire les dépôts liés, lus sans écriture, chacun avec son `project_id`
([`inventaire.md`](inventaire.md)) : leurs passages (Markdown, code) concourent comme les autres ; un passage d'un dépôt
lié se sélectionne par `--inclure git:<projet>:<chemin>`. La mission garde le `project_id` du `--root`. Les poids du
classement et les règles d'assemblage ne changent pas.

| Sortie | Contenu |
|---|---|
| (défaut) | résumé : inclus et exclus (par motif), budget estimé / limite, requête effective, une ligne par passage inclus (`document:lignes`, jetons, raison, ⚠ si non confirmé), dépassements, sélection introuvable, références de la fiche introuvables, sources non relues |
| `--json` | le manifeste `archi.doc.context-pack/1` seul ; avec `--lot` (AM-19) : `{ requete, fiche, references_introuvables, pack }`, la requête effective hors du manifeste (contrat inchangé) |
| `--texte` | le texte assemblé : un en-tête (mission, budget) puis, par passage inclus, `## document:lignes — § titres`, la raison et l'extrait recopié |

Code de sortie : 2 sans requête, lot ni sélection (ou entier invalide), 1 si le manifeste échoue à
`validateContextPack`, si un identifiant de `--inclure` ne désigne rien ou si la fiche de `--lot` est introuvable, 0
sinon. Une référence de la fiche qui ne désigne rien est signalée sans changer le code. Avec `--json` ou `--texte`, les avertissements vont sur la
sortie d'erreur. `--budget` vaut 8000, `--max` 20. Il faut une requête, une sélection, ou les deux.

## Entrées

- **Mission** : `project_id` (nom du `package.json` de `--root`, sinon son dossier), `lot` (`--lot`), `objective`
  (`--objectif`, sinon `null`). `profile` vaut `lot` avec `--lot`, sinon `null`.
- **Requête** (`--requete`) : passée au classement d'AM-15. Avec `--lot` (AM-19), la requête est dérivée de la
  fiche (chantier, premier paragraphe de l'objectif, chemins du périmètre, voir [`recherche.md`](recherche.md)) et
  `--requete` s'y ajoute ; `--lot` donne aussi les bonus `lot visé` et `projet du lot` (projet de la fiche).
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
2. **Puis les références de la fiche** (AM-19, avec `--lot`), par ordre d'apparition dans la fiche (en-tête compris),
   sans la fiche elle-même : un lot `XX-n` ou une décision `D-xxx` → l'en-tête (premier passage) de sa fiche ou de sa
   section du registre ; `` `chemin:a-b` `` (entre accents graves) → les passages qui recoupent ces lignes ;
   `` `chemin` `` seul → l'en-tête (premier passage) du fichier. Un chemin est cherché dans tous les projets
   inventoriés, dépôts liés par `--depot` compris. Une citation entre accents graves n'est un chemin que si elle
   contient `/` ou finit par une extension, sans espace, `*` ni `<`. Raison `référence de la fiche (<réf>)`,
   `explicit: false` : **soumises au budget** (motifs `doublon`, `périmé`, `budget` ci-dessous), contrairement à la
   sélection explicite ; un passage déjà explicite n'est pas repris. Une référence qui ne désigne rien est signalée
   (« référence de la fiche introuvable »). Les passages pris ici sont retirés du corpus de la recherche.
3. **Puis les résultats de la recherche** d'AM-15 sur les autres passages, par rang. Pour chacun, dans cet ordre :

| Motif d'exclusion | Condition |
|---|---|
| `doublon` | même `content_hash` qu'un passage déjà inclus ; les passages fusionnés par la recherche (`duplicates`) sont aussi listés ici |
| `périmé` | fraîcheur de la source autre que `confirmé` |
| `score` | rang au-delà de `--max` |
| `budget` | le passage ne tient pas dans le budget restant ; le remplissage **continue** avec les rangs suivants jusqu'à `--max` (AM-19) : un passage plus court, moins bien classé, entre s'il tient |

   Un résultat retenu porte la raison `résultat de recherche n° <rang> (score <score>)`, `explicit: false`.
   Le motif `secret` du contrat n'est pas produit ici (aucune détection de secret dans ce lot).
4. **Manifeste** : `schema`, `engine_version` (`archimetrics-documents <version du package.json>`), `mission`,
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

API : `buildPack({ root, archi, depots, query, lot, objective, explicit, budget, max })` → `{ pack, texts, missing,
referencesMissing, unread, query, ficheMissing }` (`query` : requête effective) ;
`assemble({ mission, query, entries, explicit, budget, max, profile, engineVersion, references, project })`, pur, sur
des passages déjà lus (`references` : `ficheReferences(fiche)`, `project` : projet de la fiche) ; `renderPack(pack, texts)`, `summarizePack(pack, notes)`, `selectExplicit(ids, entries)`.

## Limites de la V1

- Le remplissage continu (AM-19) peut faire entrer des passages courts et moins bien classés à la place d'un gros
  passage bien classé : le manifeste l'explique (exclusion `budget` du gros, rang du suivant inclus).
- Les références de la fiche sont reconnues par forme (`XX-n`, chemins entre accents graves) : une citation en prose
  d'un chemin sans accents graves n'est pas prise, une citation entre accents graves qui ressemble à un chemin sans en
  être un (`archimetrics.contexte/1`) est signalée introuvable.
- Le seuil `score` est un rang (`--max`), pas un score minimal ni relatif.
- Les jetons sont estimés ; l'écart à un tokeniseur réel n'est pas mesuré ici.
- La sélection explicite ne connaît que les passages de l'inventaire : un fichier non suivi par Git n'est pas sélectionnable.
- Le paquet n'est pas écrit sur disque ; un appelant peut garder le manifeste (`--json`) et le revérifier plus tard avec
  `refreshPack` (AM-13).
