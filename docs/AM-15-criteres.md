# AM-15 — critères d'acceptation

- [x] Mêmes entrées et mêmes sources → même sortie, ordre compris (test)
  — `test/documents/recherche.test.mjs` « mêmes entrées et mêmes sources… » (passages relus, ordre inversé) ;
  `test/documents/recherche-sources.test.mjs` « CLI chercher » (deux sorties JSON identiques).
- [x] Chaque résultat remonte à son document et à ses lignes ou à son pointeur ; score égal à la somme de ses raisons (test)
  — « chaque résultat remonte à son document et à ses lignes ; score = somme des weight × value » ; pointeurs JSON :
  `test/documents/passages.test.mjs` « JSON : un passage par pointeur… ».
- [x] Requête sans résultat, document long, doublons, source périmée (`à vérifier` reporté) couverts (tests)
  — « requête sans résultat », « document long… », « doublons… fusionnés », « source périmée… » ; source modifiée
  depuis le dernier inventaire et depuis l'artefact fourni : `recherche-sources.test.mjs`.
- [x] Passages et résultats valides selon les contrats d'AM-13 (test)
  — `passages.test.mjs` « chaque passage passe validatePassage… » ; `recherche.test.mjs` « les résultats passent
  validateSearchResult » ; `recherche-sources.test.mjs` sur dépôt et archi factices.
- [x] `recherche.md` liste l'existant lu (lolve-cartography, Claudicator, `contexte`, cockpit), ce qui est repris et d'où, ce qui est écarté et pourquoi ; un terme rare pèse plus qu'un terme fréquent (test)
  — `docs/document-context-engine/recherche.md` § « Existant lu et repris » ; test « un terme rare pèse plus qu'un
  terme fréquent (IDF) ».
- [x] `node --test` vert
  — `npm test` (`node --test`) : 141/141 dans le bac.
