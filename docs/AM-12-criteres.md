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
  — 87/87 sur un clone local du bac (`bbb7370`) avec les `node_modules` du dépôt principal (même `package-lock.json`) ;
  dans le bac même, rouge faute de `node_modules` (aucune installation faite). Aucun code ni test modifié.
