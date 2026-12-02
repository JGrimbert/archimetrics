# AM-11 — critères d'acceptation

- [x] `docs/document-context-engine/cadrage.md` couvre les cinq points de l'objectif
- [x] Faits vérifiés, hypothèses et recommandations séparés ; chaque constat cite son chemin
- [x] Graphe de provenance, synthèses persistantes, contradictions et modèle local ne sont pas imposés en V1 sans justification
- [x] Décisions bloquantes et ordre de construction explicites
- [x] Aucun fichier hors du périmètre modifié (`git diff --stat`)
- [x] `node --test` vert (tests existants inchangés)

Preuves :
- Rapport : §§ 1 à 5 (existant, cartographie, contraintes, cible, suite) ; statuts [CONSTAT], [INTERPRÉTATION],
  [HYPOTHÈSE], [À VÉRIFIER] et **Reco** ; § 4.3 (capacités différées et leur justification) ; § 5.3 (DC-1 à DC-6)
  et § 5.4 (ordre).
- `git diff --stat main` : seuls `docs/document-context-engine/cadrage.md` et ce fichier.
- `node --test` : 87/87, lancé sur un clone temporaire de `lot/AM-11` (hors du bac, `node_modules` du dépôt principal
  relié), parce que le bac n'a pas de `node_modules`.
- `archimetrics diff --base main` : 0 violation ajoutée.

Correction 1/3 (archi verify, classe « tests ») : dans le bac, `node --test` échoue sur 6 fichiers parce que
`node_modules` est absent (`ERR_MODULE_NOT_FOUND` : `typescript`, importé par `src/analyze/script.mjs`). Le lot ne
touche aucun code. Les mêmes tests passent à 87/87 avec les dépendances (clone temporaire). Case décochée tant que
l'installation des dépendances dans le bac n'est pas arbitrée.

Reprise après l'accord de l'auteur (« débloque ça ») : `npm ci` dans le bac (dépendances du `package-lock.json`,
`node_modules` ignoré par Git, aucune dépendance nouvelle) ; `node --test` dans le bac : **87/87**. Case recochée.
