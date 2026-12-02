# AM-9 — critères d'acceptation

- [x] `docMaxBytes: 2048` sur un arbre factice avec un `CLAUDE.md` de 3 000 octets → une violation avec chemin, valeur, limite (test)
  — `test/organisation.test.mjs` : `{ key: 'src/CLAUDE.md', value: 3000, limit: 2048 }`.
- [x] `docChainBytes: 6144` : chaîne racine (3 k) + dossier (2 k) + sous-dossier (2 k) → violation sur le sous-dossier seul, chaîne citée (test)
  — `{ key: 'a/b/CLAUDE.md', value: 7000, limit: 6144, chain: ['CLAUDE.md', 'a/CLAUDE.md', 'a/b/CLAUDE.md'] }`.
- [x] Défauts `null` : aucune violation nouvelle sur les fixtures existantes (test)
  — arbre factice à 30 ko de `CLAUDE.md` mesuré avec `DEFAULTS.limits` : mêmes listes qu'avant, aucune violation ; suite
  complète inchangée (82 tests d'avant verts) ; `archimetrics diff --base main` : 0 violation ajoutée.
- [x] `diff` classe ces écarts en ajoutés ou tolérés selon la baseline (test)
  — `compare` (baseline) : 1 ajoutée, 2 tolérées ; `diffMetrics` : seul l'écart absent de la base est ajouté.
- [x] `node --test` vert ; README et doc des limites à jour
  — 87/87 ; README, section « Taille des `CLAUDE.md` » ; commentaires des seuils dans `src/config.mjs`.
