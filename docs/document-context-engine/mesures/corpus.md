# Corpus de la mesure initiale (AM-12) — attentes écrites avant toute mesure

Ce fichier est commité **avant** `mesures/resultats.md` et avant le rapport `../mesure-initiale.md` (critère 1 de
la fiche AM-12). Il ne contient aucun chiffre de jetons. Les attentes sont dérivées des seules fiches des lots, lues
dans `archi:lots/<id>.md` au commit `afe6de2` d'archi.

## Choix des missions

Quatre lots clos, choisis pour leur diversité de dépôt, de nature et de chaîne :

| Id | Lot | Dépôt | Nature | Chaîne | Pourquoi |
|---|---|---|---|---|---|
| M1 | AM-8 | ArchiMetrics | code, deux commandes nouvelles | standard | antérieur à AF-86 : prompt sans extraits de fiche |
| M2 | AM-9 | ArchiMetrics | code, deux règles de configuration | courte | lot court, périmètre de code étroit et précis |
| M3 | AM-11 | ArchiMetrics (lecture de 4 dépôts) | audit documentaire, aucun code | standard | mission documentaire : le besoin est surtout hors du dépôt |
| M4 | AF-94 | ArchiForge | API + UI Vue + tests | courte | autre dépôt, périmètre large (12 chemins), front et back |

[CONSTAT `archi:runs/`] chacun a un run `archi.run/1` clos et validé ; [CONSTAT `~/.claude/projects/`] chacun a
une transcription Claude Code de sa session de bac. Ce sont les deux conditions de choix (jetons réels disponibles).

## Grille commune

Pour chaque mission : **documents nécessaires** (ce qu'un agent doit lire pour mener la mission sans explorer au
hasard), **informations critiques** (faits sans lesquels l'agent se trompe ou perd du temps ; notées I1, I2…), et
**critère de réussite** du paquet initial (configuration A ou future B).

Une information est **présente** si le prompt initial de la session la contient littéralement ou par un extrait qui
la rend lisible sans autre lecture ; **partielle** si le prompt la désigne (chemin, ligne) sans le contenu ;
**manquante** sinon.

## M1 · AM-8 — paquet de contexte et `CLAUDE.md` générés

Documents nécessaires : fiche AM-8 ; `src/analyze/script.mjs` ; `src/graph.mjs` ; `bin/archimetrics.mjs` ;
`README.md` (section des contrats JSON) ; `chantiers/evolution/state.md` ; tests existants voisins (`test/`).

Informations critiques :
- I1 le graphe résout déjà les imports vers les fichiers du projet (`src/graph.mjs:1-2`) ;
- I2 `analyzeScript` relève imports et noms exportés, pas les signatures (`src/analyze/script.mjs:4,238`) ;
- I3 la répartition des sous-commandes par `cmd` (`bin/archimetrics.mjs:40-41`) ;
- I4 la forme des sorties JSON versionnées et leur règle d'évolution (README) ;
- I5 l'interdit : ni LLM, ni réseau, ni modification d'un test existant, ni changement de seuil ;
- I6 les seuils ArchiMetrics du projet (taille de fichier, de fonction, complexité) ;
- I7 où consigner la mesure de jetons demandée (`chantiers/evolution/state.md`).

Critère de réussite : I1 à I7 présentes ou partielles, I5 et I6 présentes ; contenu de `src/analyze/script.mjs` et
`src/graph.mjs` au moins en signatures.

## M2 · AM-9 — `docMaxBytes` et `docChainBytes`

Documents nécessaires : fiche AM-9 ; `src/config.mjs` ; `src/metrics/organisation.mjs` ; `src/metrics/index.mjs` ;
le chemin commun check / baseline / diff (`src/diff*` ou équivalent) ; `README.md` (doc des limites) ; un test
existant des règles d'organisation.

Informations critiques :
- I1 les limites existantes `docMaxLines`, `docRequiredFrom`, `docLinks` et leurs défauts (`src/config.mjs:39-43`) ;
- I2 la forme d'une violation d'organisation (`key`, `value`, `limit`) (`src/metrics/organisation.mjs:55-77`) ;
- I3 le chemin par lequel une violation passe dans baseline et `diff` (ajoutée ou tolérée) ;
- I4 la règle « défaut `null` = règle désactivée » et l'interdit de changer une limite existante ;
- I5 les valeurs conseillées 2 048 et 6 144 (D-121 (a)) et le lieu de la doc des limites ;
- I6 le test d'organisation existant à imiter (fixture, arbre factice).

Critère de réussite : I1, I2, I4, I5 présentes ; I3 et I6 au moins partielles.

## M3 · AM-11 — audit et cadrage du Document Context Engine

Documents nécessaires : fiche AM-11 ; issues JGrimbert/archimetrics#2 et #5 ; `README.md` d'ArchiMetrics ;
`chantiers/evolution/state.md` ; dans ArchiForge `README.md`, `CLAUDE.md`, `src/sources/contexte.js`,
`src/sources/agent.js`, `src/base/schema.js` ; dans archi `ARCHI_ROADMAP.md`, `status.json`, `lots/AM-8.md`,
`lots/AM-9.md`, `scripts/context.mjs` ; dans ArchiRouteur `README.md`, `ARCHIROUTEUR_DECISIONS.md`.

Informations critiques :
- I1 le texte de l'issue #5 (et le cadre #2, phase 0 : aucune implémentation) ;
- I2 les assembleurs de contexte existants (`contexte` d'ArchiMetrics, extraits AF-86, contexte de chantier d'archi) ;
- I3 la persistance d'ArchiForge (SQLite dérivée) et d'ArchiMetrics (fichiers) ;
- I4 les portes LLM existantes (`src/llm/` d'ArchiMetrics, `claude -p` d'ArchiForge) et D-007 ;
- I5 le statut des lots AM-5, AM-8, AM-9 dans archi et dans `state.md` ;
- I6 l'emplacement des onglets du cockpit (pour l'onglet Documents, #9) ;
- I7 les décisions de confidentialité et d'isolation (D-034, D-007).

Critère de réussite : I1 présente ou partielle (au moins le lien et le résumé) ; I2 à I7 au moins partielles, sachant
qu'une mission d'audit est censée les chercher elle-même : le paquet initial les **désigne** plutôt qu'il ne les
contient.

## M4 · AF-94 — « Autres gestes » complet

Documents nécessaires : fiche AF-94 ; `src/cockpit/etat.js` ; `src/cockpit/gestes.js` ; `ui/src/composants/VueLot.vue` ;
`ui/src/logique/lot.js` ; les tests du cockpit qui vérifient l'absence d'un geste ; `docs/cockpit.md`.

Informations critiques :
- I1 la chaîne de `.filter(...)` qui retire les gestes (`src/cockpit/etat.js:169-196`) ;
- I2 le modèle existant d'un geste bloqué (`commande: null`, `raison`) (`src/cockpit/etat.js:197-212`) ;
- I3 le catalogue des gestes et le paramètre `lot` (`src/cockpit/gestes.js`) ;
- I4 l'affichage de `v.autres` (`ui/src/composants/VueLot.vue:148-150`) et sa construction (`ui/src/logique/lot.js`) ;
- I5 l'emplacement et la forme des tests `ui/` (`ui/**/*.test.js`) et des tests du cockpit ;
- I6 l'interdit : ne pas changer les conditions d'exécution d'un geste ;
- I7 le cas SC-1 (validé, non fusionné, série non jugée, `master`) comme scénario de test ;
- I8 la contrainte d'ArchiForge « au plus 15 fichiers par dossier » et les seuils ArchiMetrics.

Critère de réussite : I1, I2, I6, I7 présentes ; I3, I4, I5, I8 au moins partielles ; contenu de
`src/cockpit/etat.js` présent au moins pour les lignes 160-215.
