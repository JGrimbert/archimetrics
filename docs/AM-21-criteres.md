# AM-21 — critères d'acceptation

- [x] Protocole (états des sources, dépôts liés, commit de l'outil, requête dérivée, budgets, configurations, condition de bascule, idées retenues et critère de choix) commité avant tout manifeste et tout résultat (commits dans cet ordre) — `1d503e8` puis `2148255`
- [x] Pour chaque mission, configuration B, A + B et B + A′ et budget (4 000, 8 000) : manifeste JSON gardé, requête effective, jetons estimés, informations critiques P / p / ✗ selon la grille d'AM-12 inchangée, critère de réussite ; A repris d'AM-12 avec sa source citée — `mesures/remesure/resultats.md` § 2, § 4, § 5 ; A + B au seul budget 8 000 (protocole § 4) ; M3 B + A′ = B (aucune cible)
- [x] Rejouabilité : `paquet` relancé sur une copie fraîche redonne le même manifeste, vérifié pour au moins une mission — M2 identique octet pour octet ; M3 identique au nom du dossier d'ArchiRouteur près (écart écrit)
- [x] Chaque manque de B chez AM-17 suivi (levé ou non, par quelle cause) ; chaque manque restant rattaché à une cause — `resultats.md` § 6
- [x] Périmètre proposé des idées : AF-29 et `chercher` comparés aux fichiers modifiés par le lot, pour chaque idée retenue — `resultats.md` § 7 (6 idées)
- [x] Rapport avec verdict mission par mission sur la condition « B au moins A » et recommandations pour D-128 volet (a), le périmètre proposé, #3 et les réglages, présentées comme propositions — `docs/document-context-engine/remesure.md` § 4, § 8
- [x] `node --test` vert (tests existants inchangés) — 179/179 (après copie locale, non suivie, de `node_modules`)
