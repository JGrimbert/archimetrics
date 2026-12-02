# AM-12 — critères d'acceptation (copie de travail)

- [x] Corpus de 3 à 5 missions, attentes et critères de réussite écrits avant les mesures (commits dans cet ordre)
  — 4 missions ; `mesures/corpus.md` en `2eb9c97`, avant `mesures/resultats.md` (`bbb7370`) et `mesure-initiale.md` (`51024db`).
- [x] Jetons réels et estimés séparés et nommés pour chaque mission ; source de chaque chiffre citée
  — `mesures/resultats.md` § 2 (estimés), § 3-4 (réels : transcriptions, runs, `archi conso`, lancements), § 6 (paquet A′ estimé).
- [x] Informations critiques présentes et manquantes relevées par mission
  — `mesures/resultats.md` § 7, configurations A et A′.
- [x] Protocole reproductible (commits des sources, paramètres) et limites de la notation écrites
  — `mesure-initiale.md` § 2, § 4, § 5 ; scripts dans `mesures/annexe-scripts.md`.
- [x] `node --test` vert (tests existants inchangés)
  — 87/87 dans le bac après `npm ci` (dépendances verrouillées de `package-lock.json`, `node_modules/` ignoré par Git ;
  correction 1, la vérification avait échoué faute de `node_modules`). Aucun code ni test modifié.
