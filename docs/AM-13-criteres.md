# AM-13 · Critères d'acceptation

- [x] Les quatre contrats couvrent les artefacts ArchiMetrics sans imposer ses chemins internes aux autres producteurs (exemples des trois sources de D-127) — `docs/document-context-engine/exemples/artefact-{archimetrics,markdown,fiche-archi}.json` ; test « les trois sources de D-127… » (producteur tiers en `uri`, aucun `.archimetrics/` dans `src/documents/contrats`)
- [x] La provenance remonte à la source d'origine ; un changement d'empreinte rend l'artefact visiblement périmé (test) — `origin` (commit ou version obligatoire), `derived_from`, `passage.artifact_hash` ; tests `observeFreshness`/`refreshArtifact` et `stalePassages`/`refreshPack` (« à vérifier » + `stale`)
- [x] Un jeton estimé n'est jamais présenté comme réel : champ de type de mesure obligatoire (test) — `tokens.measure` obligatoire partout ; `budget.estimated` = `estimé`, `budget.measured` = `réel` ou `null` (tests)
- [x] Aucun import de `src/metrics` dans `src/documents` (test) — `test/documents/isolation.test.mjs`
- [x] `node --test` vert — 101/101 dans le bac (après `npm ci`, dépendances verrouillées)
