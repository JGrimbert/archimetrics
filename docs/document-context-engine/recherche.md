# Passages et recherche lexicale explicable (AM-15)

La recherche trouve, sans LLM, sans réseau et sans base de données (D-127), les passages de l'inventaire d'AM-14
([`inventaire.md`](inventaire.md)) qui répondent à une requête. Le classement s'explique (chaque point du score a une
raison) et se rejoue (mêmes entrées, mêmes sources → même sortie, ordre compris). Code : `src/documents/passages/`,
`src/documents/recherche/` ; tests : `test/documents/passages.test.mjs`, `test/documents/recherche*.test.mjs`.
L'assemblage budgété d'un paquet de contexte est la partie 2 (AM-16).

```
archimetrics chercher <requête> | --lot <id> [<requête>] [--root .] [--archi <dossier>] [--depot <dossier>]… [--lot <id>] [--max n] [--json]
```

Sans `--json` : une ligne par résultat (rang, score, `document:lignes` ou `document#pointeur`, ⚠ si la source n'est
pas confirmée), le chemin de titres (`§ A › B`), puis les raisons sous la forme `critère poids×valeur + …`.
Avec `--json` : `{ "query", "results": [...], "unread": [...], "invalid": [...] }` ; chaque résultat est au contrat
`archi.doc.search-result/1` (AM-13), son passage au contrat `archi.doc.passage/1`, sans le texte. Code de sortie : 2
sans requête ni lot, 1 si un résultat échouait au contrat ou si la fiche du lot est introuvable, 0 sinon. `--max`
vaut 10 par défaut.

**Requête dérivée de la fiche (AM-19).** Avec `--lot <id>`, la requête est construite depuis la fiche inventoriée
(`archi://lots/<id>`, donc avec `--archi`) : le champ `chantier:`, le premier paragraphe de `## Objectif` (jusqu'à la
première ligne vide ou au titre suivant) et les chemins du `perimetre` (jokers ôtés : `src/a/**` → `src/a`,
`test/*.test.mjs` → `test`), joints par une espace ; une requête donnée s'y **ajoute** (en fin), elle ne la remplace
pas. La requête effective est rendue en tête de la liste lisible et dans le champ `query` du JSON (et de chaque
résultat), avec `fiche` (l'identifiant, ou `null`). Fiche introuvable : avertissement sur la sortie d'erreur, requête
donnée seule, code 1. Code : `src/documents/recherche/fiche.mjs`.

La recherche lance l'inventaire **sans écrire son cache** (`runInventory({ write: false })`) : la fraîcheur reportée
est celle constatée face au dernier `archimetrics inventaire`. `--depot` (répétable, AM-18) ajoute les artefacts et
passages des dépôts liés, chacun avec son `project_id` ([`inventaire.md`](inventaire.md)) ; rien n'y est écrit.

## Passages

| Source | Découpage | `section` | `lines` / `pointer` |
|---|---|---|---|
| Markdown (`.md`, fiches, décisions) | un passage par titre ATX `#`…`######` (hors blocs de code clôturés) ; le texte avant le premier titre (en-tête de fiche) forme une section `[]` | chemin des titres englobants | lignes 1-indexées, fin incluse, lignes vides de fin retirées |
| Section longue | tranches consécutives de `maxLines` lignes au plus (40 par défaut, paramètre de `passagesOf`) | même chemin | lignes de la tranche |
| JSON (`location` en `.json`) | un passage par membre de premier niveau ; un membre sérialisé de plus de `maxLines` × 80 caractères est descendu, jusqu'à 3 niveaux | clés du chemin | `pointer` RFC 6901 (`/files/0`, `~0` et `~1` échappés), `lines: null` |
| JSON invalide ou scalaire | repli sur le découpage par lignes | `[]` | lignes |
| Code (`git.code`, AM-18) | en-tête (lignes avant la première déclaration : commentaire de tête, imports), puis un passage par déclaration de premier niveau | `[]` pour l'en-tête, `[nom déclaré]` | lignes 1-indexées, lignes vides de début et de fin retirées |
| Déclaration longue | tranches de `maxLines` lignes, comme une section Markdown | même nom | lignes de la tranche |
| Code sans déclaration reconnue | repli par tranches de `maxLines` lignes | `[]` | lignes |
| `.vue`, `.svelte` | le bloc `<template>` (Svelte : le balisage hors `<script>` et `<style>`), puis l'en-tête et les déclarations du bloc `<script>`, puis le bloc `<style>` | `['<template>']`, `['<script>']`, `[nom]`, `['<style>']` | lignes du fichier |

**Déclaration de premier niveau** (découpage lexical, sans analyseur syntaxique) : ligne en colonne 0 commençant par
`export`, `function`, `async function`, `class`, `const|let|var <nom> =` (ou `<nom>:` en TypeScript) ; en Python,
`def`, `async def`, `class`. Le nom est l'identifiant qui suit le mot-clé (`export default` sans nom → `default` ;
réexport `export { … }` → la ligne abrégée). Les commentaires (`//`, `/*`, `*`, `#`) et décorateurs (`@`) collés
au-dessus d'une déclaration, sans ligne vide, lui appartiennent ; la déclaration court jusqu'à la suivante.
Limites : une ligne en colonne 0 dans une chaîne multiligne peut ouvrir une fausse déclaration ; une déclaration
indentée (dans un `if`, un `namespace`) reste dans la précédente ; une interface ou un type TypeScript non exporté n'est
pas une déclaration.

Chaque passage porte `artifact_hash` (empreinte du texte relu) et `content_hash` (empreinte de son extrait), avec la
normalisation CRLF→LF d'AM-14 : même découpage et mêmes empreintes sous Windows et sous Linux. Jetons estimés
(`caractères/4`). Le champ facultatif `text` sert au classement et n'est pas publié dans les résultats.

Relecture des sources (`src/documents/recherche/sources.mjs`) : `{ path }` sous le dossier du `project_id` de
l'artefact (racine ou dépôt lié, `roots` de l'inventaire), sinon sous la racine ;
`archi://lots/<id>` → `lots/<id>.md` du référentiel (sinon la fiche dont l'en-tête porte cet `id`) ;
`archi://decisions/<D-xxx>` → la section du registre, **lignes relatives à la section** (l'artefact est la section).
Une source illisible est listée dans `unread`, sans passage.

## Classement

Le score d'un passage est **la somme des `weight × value` de ses raisons**. Un passage sans raison n'est pas un
résultat ; une requête qui ne trouve rien rend une liste vide.

| Critère (`criterion`) | Poids | Valeur |
|---|---|---|
| `titre` | 3 | BM25 des termes de la requête dans le titre de l'artefact |
| `section` | 2 | BM25 dans le chemin de titres du passage |
| `chemin` | 1,5 | BM25 dans le chemin du fichier (ou l'URI) |
| `corps` | 1 | BM25 dans le texte du passage |
| `référence X` | 4 | pour chaque référence explicite de la requête (`D-046`, `AM-15`, `#8`) : 1 si elle désigne le document (titre, chemin, titres), + 0,5 si le texte la cite |
| `lot visé X` | 2 | avec `--lot X`, même valeur que ci-dessus pour X ; seulement sur un passage déjà retenu par un autre critère |
| `projet du lot X` | 2 | valeur 1 (AM-19) : avec `--lot`, pour un passage dont le `project_id` est X, le `projet:` de la fiche ; seulement sur un passage déjà retenu par un autre critère (le bonus seul ne crée pas de résultat) |

- **Termes** : la requête, références ôtées, est découpée sur tout ce qui n'est ni lettre ni chiffre puis sur les
  frontières camelCase (`getUserList` → `get user list`), mise en minuscules sans accents ; mots vides FR/EN et termes
  d'un caractère retirés ; chaque terme compte une fois.
- **BM25** : `Σ idf(t) × tf·(k1+1) / (tf + k1·(1 − b + b·longueur/longueur moyenne))`, `k1 = 1,2`, `b = 0,75`,
  longueur moyenne par champ sur le corpus ; `idf(t) = ln(1 + (N − df + 0,5) / (df + 0,5))`, `N` passages, `df` passages
  contenant `t` (tous champs). **Un terme rare pèse plus qu'un terme fréquent.** Valeurs arrondies à 10⁻⁴, score à 10⁻⁶.
- **Égalités** : départagées par l'identifiant du passage (`artifact_id`, puis première ligne complétée de zéros ou
  pointeur), comparaison de chaînes indépendante de la locale.
- **Doublons** : passages de même `content_hash` fusionnés ; le mieux classé reste, les autres sont listés dans le
  champ `duplicates` (`artefact:lignes`), champ supplémentaire toléré par le contrat (ADR d'AM-13, évolution compatible).
- **Fraîcheur** : celle de l'artefact dans l'inventaire si elle n'est pas `confirmé` ; sinon l'empreinte du texte relu
  la décide (`observeFreshness`) : une source changée depuis l'artefact donne `à vérifier`.
- **Index** : termes par champ, `df` et longueurs moyennes, gardés en mémoire et invalidés par une empreinte sha256 des
  passages (`artifact_id`, position, `content_hash`).

Le texte des documents est une donnée : il est découpé et compté, jamais interprété comme une consigne.

## Existant lu et repris

Lu en lecture seule, par chemins absolus, depuis le bac (les quatre sources étaient lisibles) :

| Source | Ce qui y est | Repris ici |
|---|---|---|
| lolve-cartography, `C:/lolve-cartography/lib/context/method-search.cjs` (`MethodSearch`, utilisé par Claudicator) | index MiniSearch TF-IDF de méthodes de code, `SEARCH_BOOST`, `tokenizeCamel`, `STOPWORDS`, `_fingerprint`, bonus de référence explicite (`Classe.methode`, +50), relance élargie sans résultat, recherche floue et par préfixe | `tokenizeCamel` (l. 42-49) → `tokenize` (`termes.mjs`), étendu aux lettres Unicode et aux accents ; `STOPWORDS` (l. 15-21) ; pondération par champ (`SEARCH_BOOST`, l. 24-36) → `FIELDS` (`index-lexical.mjs`) ; invalidation par empreinte (`_fingerprint`, `_buildIndex`, l. 55-61 et 117-124), en sha256 sur les `content_hash` plutôt qu'en md5 sur les clés ; l'idée du bonus de référence explicite → critère `référence X`, avec un poids fixe et affiché |
| lolve-cartography, `lib/context/search-session.cjs` (`SearchSession`) | exclusions, relance, expansion par voisins (classe, créateurs), niveaux de contexte, `toContext`, `toPrompt` | rien (voir ci-dessous) |
| Claudicator, `C:/claudicator/scripts/cartography-search.cjs` ; `src/lib/server/services/cartography.ts` | mots vides FR (`STOP_WORDS`, l. 3-8), dossiers ignorés, grep de secours ; `fuse.js` en dépendance | `STOP_WORDS` (sans accents) ajoutés aux mots vides |
| ArchiMetrics, `archimetrics contexte` (`src/contexte/paquet.mjs`) | paquet de contexte de code : cibles, voisins du graphe d'imports en signatures, jetons, budget | rien pour le classement ; la mesure des jetons (`caractères/4`) est déjà celle d'AM-14 ; le budget relève d'AM-16 |
| ArchiForge, cockpit (`C:/jgr/archiforge/src/cockpit/index-archi.js`, `rechercher`, `rangDe`) | recherche d'entités (lots, décisions, runs) sans casse ni accents, rang 0 id exact → 3 résumé, tri par rang puis id | comparaison sans casse ni accents (`fold`) ; départage des égalités par l'identifiant |

Recopie adaptée en ESM, mention de la source en commentaire ; aucun import d'un autre dépôt, aucune dépendance npm.

**Écarté, et pourquoi :**

- **MiniSearch, fuse.js** : dépendances npm exclues par la fiche (« JS pur ») ; BM25 tient en quelques lignes et son
  score se décompose terme à terme, ce que le score opaque de MiniSearch ne permet pas d'afficher en raisons.
- **Recherche floue et par préfixe** (`fuzzy: 0.2`, `prefix: true`) : un rapprochement approximatif rend une raison
  difficile à lire (« pourquoi ce passage ? ») et change avec le vocabulaire du corpus ; la V1 reste exacte.
- **Relance élargie sans résultat** (`findRelevantMethods`, `_isRetry`) : une requête sans résultat rend une liste
  vide, constat utile ; une relance silencieuse masquerait l'absence.
- **Expansion par voisins, exclusions, niveaux de contexte, `toPrompt`** (`SearchSession`) : propres au code (classes,
  créateurs) ou à l'assemblage d'un contexte pour un LLM ; l'assemblage budgété est AM-16, la synthèse est interdite ici.
- **Grep de secours de Claudicator** : la recherche porte sur l'inventaire, pas sur l'arbre de fichiers.
- **Rôles et méthodes privées** (`excludeRoles`, `isPrivate`) : sans équivalent pour des documents.

## Limites de la V1

- Recherche exacte après normalisation : ni racinisation (`passage` ≠ `passages`), ni synonymes, ni faute de frappe.
- Poids fixés à la main (3 / 2 / 1,5 / 1 / 4 / 2 / 2), non appris ; à recalibrer sur un corpus de requêtes (AM-16 ou après).
- Les références reconnues ont la forme `XX-n` (1 à 4 majuscules) ou `#n` ; une référence en minuscules n'est pas
  reconnue comme telle (elle reste deux termes).
- Lignes d'une décision relatives à sa section du registre, pas au fichier `ARCHI_DECISIONS.md`.
- L'index est reconstruit à chaque commande (le mémo en mémoire ne sert qu'au sein d'un même processus).
- Un relevé JSON très gros donne beaucoup de passages (un par élément au troisième niveau au plus).
