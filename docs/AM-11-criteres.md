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
