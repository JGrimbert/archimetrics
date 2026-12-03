# AM-18 — critères d'acceptation

- [x] Fichiers de code suivis inventoriés en `git.code`, chacun valide (`validateArtifact`) ; fichier trop gros ou minifié signalé, jamais caché ; fichier non suivi absent (tests) — `src/documents/inventaire/git-code.mjs` ; `test/documents/inventaire-code.test.mjs` (« code suivi inventorié… », « CLI inventaire : les fichiers écartés apparaissent… ») : `dist/gros.js` (> 256 Ko) et `dist/min.js` (ligne > 1 000 caractères) signalés `écarté`, `src/brouillon.js` non suivi absent
- [x] Passages de code : en-tête, une déclaration par passage avec son nom en section, tranches au-delà de `maxLines`, repli par lignes, `.vue`/`.svelte` par blocs ; lignes exactes (tests sur arbres factices) — `src/documents/passages/code.mjs` ; `test/documents/passages-code.test.mjs` (8 tests ; JS, Python, `.vue`, `.svelte`, tranches, repli, texte de chaque passage égal aux lignes annoncées, CRLF)
- [x] `--depot` répétable sur `inventaire`, `chercher`, `paquet` : artefacts et passages du dépôt lié avec son `project_id` ; dossier non Git signalé ; aucune écriture dans le dépôt lié (test) — `test/documents/inventaire-code.test.mjs` (« --depot : artefacts… », « --depot sur chercher et paquet… », « CLI : --depot répétable… », « aucune écriture dans le dépôt lié… », empreinte de chaque fichier du dépôt lié inchangée)
- [x] Déterminisme : deux passages sur des sources inchangées, avec ou sans `--depot`, donnent la même sortie (test) — `inventaire-code.test.mjs` (« déterminisme… ») : inventaire, `search` et `buildPack`, sans et avec deux dépôts liés
- [x] Aucun import de `src/metrics` ni de `src/analyze` dans `src/documents`, aucune dépendance nouvelle (test) — `inventaire-code.test.mjs` (« aucune dépendance npm nouvelle… ») et `isolation.test.mjs` (inchangé)
- [x] Doc et README à jour, volumes relevés — `inventaire.md` (producteur `git.code`, `--depot`, exclusions, volumes : ArchiMetrics seul 140 artefacts / 1 169 passages / `chercher` ≈ 0,25 s ; + archi + ArchiForge 864 / 6 529 / ≈ 1,9 s), `recherche.md` (passages de code), `paquet.md` (`--depot`), README
- [x] `node --test` vert — 171/171 dans le bac (comme pour AM-17 : `node_modules`, ignoré par Git, copié depuis `C:/jgr/archimetrics` ; sans lui, les tests qui chargent `typescript` échouent)

## Attendus de tests changés

L'arbre factice d'AM-14 (`test/documents/arbres-factices.mjs`, `makeRepo`) suit `src/a.js` : ce fichier devient un
artefact `git.code`. Dans `test/documents/inventaire.test.mjs` :

- « trois producteurs couverts… » : `git:factice:src/a.js` ajouté à la liste attendue des identifiants ;
- « CLI inventaire… » : `9 artefact(s)` → `10 artefact(s)` (avec `--archi`) et `5` → `6` artefacts en JSON (sans).

Aucun autre attendu existant n'a changé (recherche, paquet et CLI d'AM-15 et AM-16 passent tels quels).
