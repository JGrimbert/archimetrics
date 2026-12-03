# AM-16 — critères d'acceptation

- [x] Mêmes entrées et mêmes sources → même manifeste (test)
  — `test/documents/paquet.test.mjs` « mêmes entrées et mêmes sources → même manifeste, quel que soit l'ordre des passages »
- [x] Budget insuffisant : sélection explicite gardée, `overrun` signalé ; résultats non explicites exclus pour `budget` (test)
  — « budget insuffisant : la sélection explicite reste incluse avec un overrun… », « plusieurs passages explicites… »,
  « les résultats entrent par rang tant que le budget tient… » ; CLI : `paquet-cli.test.mjs` (dépassement au résumé)
- [x] Chaque extrait inclus remonte à son document et à ses lignes ; doublons et sources périmées exclus ou signalés (tests)
  — « chaque extrait inclus remonte à son document et à ses lignes… », « doublons… », « source périmée… »
- [x] Jetons toujours `estimé` avec leur méthode, `measured` à `null` ; manifeste valide (test)
  — « jetons toujours estimés caractères/4, measured à null ; manifeste valide avec engine_version » ; `--json` validé
  dans `paquet-cli.test.mjs`
- [x] `node --test` vert — 154 tests, 154 réussis (2026-12-03, après correction) ; sans `node_modules`, les commandes documentaires (inventaire, chercher, paquet) passent aussi : bin les charge sans src/metrics
