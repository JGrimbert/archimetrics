# AM-19 — critères d'acceptation

- [x] Requête dérivée de la fiche (chantier, objectif, chemins du périmètre), `--requete` ajoutée, requête effective rendue ; fiche absente signalée (tests)
  — `src/documents/recherche/fiche.mjs` (`parseFiche`, `ficheQuery`, `missionQuery`) ; `chercher` et `paquet` : requête effective dans le résumé, `query` du JSON de `chercher`, `{ requete, fiche, references_introuvables, pack }` du `--json` de `paquet` avec `--lot` ; fiche absente → avertissement, code 1. Tests : `test/documents/fiche.test.mjs` (tests 1, 2, 5).
- [x] Références de la fiche (lot, décision, `chemin:a-b`, chemin seul, dépôt lié) prises après l'explicite et avant la recherche, soumises au budget, référence introuvable signalée (tests)
  — `src/documents/recherche/fiche.mjs` (`ficheReferences`), `src/documents/paquet/references.mjs` (`selectReferences`), `addReferences` dans `assemblage.mjs`. Tests : `test/documents/fiche.test.mjs` (tests 3, 4, 5).
- [x] Bonus `projet du lot` : à scores égaux par ailleurs, un passage du projet de la fiche passe devant celui d'un autre projet ; jamais de résultat créé par le bonus seul (tests)
  — `PROJECT_WEIGHT` 2, `PROJECT_VALUE` 1 dans `classement.mjs`. Test : `test/documents/recherche.test.mjs` (« bonus projet du lot »).
- [x] Remplissage continu : un passage trop gros exclu pour `budget` n'arrête pas l'inclusion des suivants qui tiennent ; manifeste valide (`validateContextPack`) et déterministe (tests)
  — `verdict` sans drapeau `full`. Test : `test/documents/paquet.test.mjs` (« remplissage continu »).
- [x] `contexte --budget` tient le budget quand les cibles seules le dépassent, coupe décrite ; sans budget, sortie identique à avant (tests)
  — `shrinkTargets` dans `src/contexte/paquet.mjs` ; champ ajouté `coupe.cibles` (`{ reduites: [{ chemin, symbole, reduction, jetonsRetires }], jetonsRetires }`, `null` si les cibles sont intactes). Tests : `test/contexte.test.mjs` (nouveau test AM-19). Sans budget : sortie de `contexte` comparée octet pour octet à celle de `main` (arbre de `main` extrait par `git archive` dans un dossier temporaire) sur trois appels, identique.
- [x] Attendus changés listés et justifiés ; doc et README à jour
  — voir ci-dessous ; `docs/document-context-engine/recherche.md`, `paquet.md`, README (sections `contexte`, `chercher`, `paquet`), en-tête de `bin/archimetrics.mjs`.
- [x] `node --test` vert
  — 179/179 (`node --test`, après copie locale de `node_modules` dans le bac).

## Attendus de tests changés

| Test | Avant | Après | Raison |
|---|---|---|---|
| `test/contexte.test.mjs`, « --budget coupe d'abord les plus lointains et le dit » (budget 1) | message `'les cibles ne sont jamais coupées'` sur `cibles.length === 1` | même valeur (`cibles.length === 1`, `tenu: false`), message « la cible est réduite, jamais retirée », et la sortie dit que les en-têtes seuls dépassent | point 5 : les cibles sont désormais coupées au budget ; à 1 jeton, même l'en-tête dépasse |

Aucun autre attendu n'a changé :
- le test d'AM-16 « budget insuffisant » (`test/documents/paquet.test.mjs`) passe tel quel : la sélection explicite y dépasse déjà le budget, si bien qu'aucun résultat ne tient, remplissage continu ou non ; le test « les résultats entrent par rang tant que le budget tient » passe aussi sans changement (sur son corpus, aucun résultat plus petit ne tient après le premier exclu) ;
- les tests de classement d'AM-15 avec `--lot` appellent `rank` sans `project` : pas de bonus, scores et ordre inchangés ; le test `buildPack` de `paquet-cli.test.mjs` (lot AM-1, fiche présente) passe avec la requête dérivée.

## Écarts et choix de lecture

- `paquet --json` avec `--lot` rend `{ requete, fiche, references_introuvables, pack }` (la requête « hors manifeste ») ; sans `--lot`, le manifeste seul, comme avant.
- Une référence de la fiche introuvable est signalée (résumé, sortie d'erreur, `references_introuvables`) sans changer le code de sortie ; une fiche introuvable donne le code 1.
- `contexte` : la réduction aux signatures puis la troncature partent toutes deux de la dernière cible et s'arrêtent dès que le budget tient.
- `npm run controle` (AF-83) n'existe pas dans le `package.json` de la base : contrôle fait par `node --test` et `archimetrics diff --base main` (0 violation ajoutée).
