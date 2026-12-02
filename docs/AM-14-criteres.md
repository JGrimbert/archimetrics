# AM-14 · Critères d'acceptation

- [x] Deux passages sur des sources inchangées donnent une sortie identique (test) — `test/documents/inventaire.test.mjs`, « deux passages sur des sources inchangées… » (sortie JSON et cache identiques octet pour octet)
- [x] Fichier modifié, supprimé, source illisible : `à vérifier` ou signalement, artefact jamais caché (tests) — `test/documents/inventaire-fraicheur.test.mjs` : modifié (`stale.expected`/`observed`), supprimé (listé sur deux passages, `observed: null`), illisible (signalement `illisible`, listé), référentiel ou dossier absent (signalement `absent`, listé)
- [x] Même empreinte pour un contenu en CRLF et en LF (test) — `contentHash` (CRLF et CR → LF) ; tests « même empreinte… » et « passer de LF à CRLF ne rend pas un artefact périmé »
- [x] Chaque artefact produit passe `validateArtifact` ; trois producteurs couverts sur des arbres factices (tests) — « trois producteurs couverts… » (git, archimetrics, archi : 9 artefacts), validation aussi dans chaque test de fraîcheur et dans le test de la CLI `--json`
- [x] Aucun import de `src/metrics` dans `src/documents`, aucune écriture hors `.archimetrics/documents/` (test) — `test/documents/isolation.test.mjs` (parcourt aussi `src/documents/inventaire`) ; « aucune écriture hors .archimetrics/documents/ » (empreintes des arbres dépôt et archi avant/après) et « seul index.mjs écrit… »
- [x] `node --test` vert — 119/119 dans le bac (après `npm ci`, dépendances verrouillées)
