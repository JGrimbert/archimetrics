# Document Context Engine : audit de l'existant et cadrage (AM-11)

> Lot AM-11 (cadre AM-10, issue JGrimbert/archimetrics#5, phase 0 de #2). **Rapport seul : aucun code, schéma,
> configuration, index ou appel LLM.** Rédigé le 2026-12-03 sur `lot/AM-11` (base `main` = `086e7be`).
>
> Chaque affirmation porte un statut :
> - **[CONSTAT]** : vérifié, avec le chemin (et la ligne quand elle aide) ;
> - **[INTERPRÉTATION]** : lecture raisonnée des constats ;
> - **[HYPOTHÈSE]** : supposition à éprouver ;
> - **[À VÉRIFIER]** : point non établi faute d'accès ou de temps.
>
> Les recommandations sont marquées **Reco**. Chemins : relatifs à ArchiMetrics, sinon préfixés par `archiforge:`
> (`C:\jgr\archiforge`), `archi:` (`C:\jgr\archi`) ou `archirouteur:` (`C:\jgr\archirouteur`). Ces trois dépôts ont été
> lus sans y écrire. Les issues #2 à #9 ont été lues par l'API publique de GitHub, en GET.

## 0. En bref

- **Le cœur déterministe existe déjà en partie, mais il est dispersé.** On trouve :
  - un paquet de code budgété (`archimetrics contexte`) [CONSTAT `src/contexte/paquet.mjs`] ;
  - des extraits de fiche plafonnés à 8 k jetons [CONSTAT `archiforge:src/sources/contexte.js:65`] ;
  - un contexte de chantier borné à 300 lignes [CONSTAT `archi:scripts/context.mjs:19`] ;
  - une recherche d'entités dans le cockpit [CONSTAT `archiforge:src/cockpit/index-archi.js:167`].

  Il n'existe en revanche ni registre d'artefacts commun, ni index de contenu, ni manifeste de paquet documentaire.
- **Reco V1** : un registre d'artefacts calculé (aucune base nouvelle), un découpage en sections Markdown, un classement
  lexical explicable, un assembleur budgété et un manifeste JSON versionné. Le tout sans LLM et sans réseau. Différés :
  graphe de provenance persistant, synthèses, contradictions et LLM local (§ 4.3).
- **Quatre décisions bloquent la suite** (§ 5.3) :
  - **DC-1** : le dépôt hôte du moteur ;
  - **DC-2** : la persistance de l'inventaire ;
  - **DC-3** : le périmètre des sources de la V1 ;
  - **DC-4** : le dépôt de l'onglet Documents.

## 1. Existant

### 1.1 ArchiMetrics (dépôt de ce lot)

**Socle technique**
- [CONSTAT `package.json`] CLI Node ≥ 20 en ESM, deux dépendances (`typescript`, `@vue/compiler-sfc`), `npm test` = `node --test`.
- [CONSTAT `README.md:18`] Analyse statique seulement, rien n'est exécuté.
- [CONSTAT `src/git.mjs:7`] Git en lecture seule : `READ_ONLY = rev-parse, archive, log, status, ls-files, remote`.

**Contrats versionnés publiés** (règle commune : un champ facultatif ajouté ne change pas la version, `README.md:163`)

| Contrat | Schéma ou documentation |
|---|---|
| `archimetrics.metrics/1` | [CONSTAT `schemas/metrics.schema.json`] |
| `archimetrics.metrics-diff/1` | [CONSTAT `schemas/metrics-diff.schema.json`] |
| `archimetrics.review/1` | [CONSTAT `schemas/review.schema.json`] |
| `archimetrics.contexte/1` | documenté au README seulement, sans schéma publié [CONSTAT `README.md:216-232` ; `chantiers/evolution/state.md:266`] |

**Validateur et LLM**
- [CONSTAT `src/schema.mjs:72`] Validateur JSON Schema minimal, sans dépendance.
- [CONSTAT `src/llm/provider.mjs:59`] LLM via la seule porte `createProvider` : Ollama (`src/llm/ollama.mjs:8`, `127.0.0.1:11434`) ou serveur compatible OpenAI.
- [CONSTAT `src/llm/provider.mjs:28-45`] Toute adresse hors boucle locale est refusée sans `--allow-remote` (D-007).
- [CONSTAT `src/llm/json.mjs:49`] Sortie JSON validée, avec réessai.

**Contexte**
- [CONSTAT `src/contexte/model.mjs:12`] Jetons estimés à 4 caractères par jeton, sans tokeniseur.
- [CONSTAT `src/contexte/paquet.mjs:130`] `buildPaquet` : cibles entières, voisins réduits à leurs signatures, budget appliqué en retirant d'abord les plus lointains.
- [CONSTAT `src/contexte/claude-md.mjs:57`] Bloc `CLAUDE.md` calculé.

**Revue et sécurité**
- [CONSTAT `src/review/exclude.mjs:12-36`] Exclusion des secrets par nom de fichier.
- [CONSTAT `src/review/exclude.mjs:62`] Masquage des lignes de secret avant toute passe LLM.
- [CONSTAT `src/review/exclude.mjs:23`] Exclusion des binaires, des fichiers générés et des diffs de plus de 200 000 caractères.

**Persistance** : aucune base ; tout est en fichiers. [CONSTAT `.gitignore`] `.archimetrics/` est ignoré.

### 1.2 ArchiForge

**Socle technique**
- [CONSTAT `archiforge:package.json` ; `archiforge:README.md:35`] CLI Node ESM (Node ≥ 22.13), sans dépendance d'exécution, avec `node:sqlite`.
- [CONSTAT `archiforge:README.md:17-20`] Cockpit en Vue 3 + Vite, flux SSE.
- [CONSTAT `archiforge:src/cockpit/serveur.js:78`] Cockpit servi sur `127.0.0.1`.

**Lots**
- [CONSTAT `archiforge:src/cockpit/etat.js:43`] Les fiches `lots/<id>.md` sont lues dans archi.
- [CONSTAT `archiforge:src/sources/git.js:31`] Bac = worktree dans `%TEMP%\archiforge-bacs`, branche `lot/<id>`.
- [CONSTAT `archiforge:src/sources/agent.js:18`] La session tourne en `claude -p … --dangerously-skip-permissions --output-format stream-json`.
- [CONSTAT `archiforge:README.md:155`] Ce mode sans restriction est un risque accepté par l'auteur.
- [CONSTAT `archiforge:src/sources/agent.js:287-307`] Le prompt (`promptDeSession`) assemble consignes, fiche, extraits (AF-86) et paquet ArchiMetrics.
- [CONSTAT `archiforge:src/sources/agent.js:328-330` ; `archiforge:src/moteur/production.js:357`] Le contrat de fin `archiforge.fin/1` est recoupé avec Git.

**Persistance**
- [CONSTAT `archiforge:src/cli.js:73` ; `archiforge:src/base/schema.js:5,47-294`] SQLite dérivée `.archiforge/archi.sqlite` (`archiforge.base/1`, 24 tables : projet, lot, critère, run, issue, décision…), reconstruite entière par `index`.
- [CONSTAT `archiforge:CLAUDE.md:22`] Journaux JSONL et `donnees/*.json`.

**Recherche**
- [CONSTAT `archiforge:src/cockpit/serveur.js:36` ; `archiforge:src/cockpit/index-archi.js:167`] `GET /api/recherche?q=` porte sur les entités (lot, décision, run, issue), pas sur le contenu des documents.
- [CONSTAT `archiforge:src/analyse/doublons.js`] Doublons détectés par Jaccard sur les titres.
- [CONSTAT, recherche par le sous-agent] Aucun FTS, aucun embedding.

**LLM**
- [CONSTAT `archiforge:src/sources/agent.js:87`] Seul le CLI `claude` est employé ; les variables d'API sont retirées de l'environnement de l'agent.
- [CONSTAT, recherche] Aucun Ollama, aucun routage de modèles.

**Interface**
- [CONSTAT `archiforge:ui/src/logique/grille-lot.js:131-134`] Onglets d'un lot : `session, objectif, journal, mesures, commits`.
- [CONSTAT `archiforge:ui/src/composants/lot/OngletsLot.vue`] Rendu par `ModuleOnglets`.
- [CONSTAT `archiforge:CLAUDE.md:23`] Contrainte : au plus 15 fichiers par dossier.

**Usage d'ArchiMetrics**
- [CONSTAT `archiforge:src/sources/contexte.js:11,13,24` ; `archiforge:src/moteur/production.js:339`] `archimetrics contexte` est appelé sur les cibles du périmètre, avec un budget de 12 000 jetons et au plus 60 000 caractères.
- [CONSTAT `archiforge:src/cockpit/lot.js:49-52`] `metrics-diff.json` est lu par le cockpit.
- [CONSTAT, recherche] `metrics.json` et `claude-md` ne sont pas consommés.

**Extraits AF-86**
- [CONSTAT `archiforge:src/sources/contexte.js:65-66,127-143`] `PLAFOND_EXTRAITS_JETONS = 8_000`, 4 caractères par jeton : état Git, puis extraits dans l'ordre de la fiche, omis et comptés au-delà du plafond.
- [INTERPRÉTATION] C'est déjà un « assembleur budgété » minimal, propre aux fiches.

### 1.3 archi (référentiel) et ArchiRouteur

**archi**
- [CONSTAT `archi:scripts/lot.mjs:15-19`] Fiches au frontmatter validé.
- [CONSTAT `archi:schemas/run.schema.json`] Runs au format `archi.run/1`.
- [CONSTAT `archi:scripts/context.mjs:263`] Contexte de chantier `context/<projet>-<chantier>.md`, ignoré par Git.
- [CONSTAT `archi:scripts/idee.mjs`] Idées dans `idees/`.
- [CONSTAT `archi:scripts/verify.mjs:18`] Vérifications dans `verifications/`, ignorées par Git.
- [CONSTAT, recherche] Études dans `etudes/`, rédigées à la main.
- [CONSTAT `archi:ARCHI_DECISIONS.md`] Le fichier des décisions est volumineux. [INTERPRÉTATION] C'est le premier candidat d'une relecture coûteuse.

**ArchiRouteur**
- [CONSTAT `archirouteur:README.md:3,11`] Documents seuls, aucun code. Rôle : router entre `claude -p` et Qwen local.
- [CONSTAT `archirouteur:ARCHIROUTEUR_ROADMAP.md:9`] R-1, le pilote, n'a pas démarré.
- [CONSTAT `archirouteur:ARCHIROUTEUR_DECISIONS.md:21-43`] DR-1 à DR-4 sont « proposée ».
- [CONSTAT, recherche] Aucune occurrence de « DR-1 » dans archi.

### 1.4 Statuts AM-5, AM-8, AM-9 rapprochés

| Lot | archi (fiche, run) | ArchiMetrics (`main`, `state.md`) | Écart |
|---|---|---|---|
| AM-5 | [CONSTAT] aucune fiche `archi:lots/AM-5.md` ; « AM-5 ▶ » dans `archi:ARCHI_ROADMAP.md:16` | [CONSTAT] non fait : pas de champ `discovery` de premier niveau dans `schemas/metrics.schema.json` (seul `cfg.discovery`, `src/discover/index.mjs:52`) ; `state.md:42` « prochain lot : AM-5 » | Annoncé sans fiche ; D-021 (page « Découverte ») en attente |
| AM-8 | [CONSTAT `archi:lots/AM-8.md:5`] `validé` (run `archimetrics-AM-8-20261127-0808.json`) | [CONSTAT `git log main`] `b5b868b`…`edb6b7d` sur `main` ; **`state.md:38` dit encore « ni poussé ni fusionné : à valider »** | `state.md` périmé |
| AM-9 | [CONSTAT `archi:lots/AM-9.md:5`] `validé`, 5/5 | [CONSTAT] `5cd1857`, `086e7be` sur `main` ; **absent de `state.md`** (en-tête « vérifié le 2026-11-23 ») | `state.md` muet |

Autres écarts :
- [CONSTAT, sous-agent] AM-10 et AM-11 sont absents de `archi:ARCHI_ROADMAP.md`, `ARCHI_NEXT_STEPS.md` et `status.json`.
- [CONSTAT, sous-agent] `archi:status.json` pointe ArchiMetrics sur `edb6b7d`, pas sur `086e7be`.
- [CONSTAT, sous-agent] `archi:ARCHI_PROJECT_REGISTRY.md` date du 2026-11-23.
- **Reco** : mettre `state.md` à jour (AM-8, AM-9) et créer la fiche AM-5 ou la retirer de la roadmap, par des gestes d'archi ou de l'auteur. Ce lot ne le fait pas (interdit, périmètre).

## 2. Cartographie

### 2.1 Producteurs et consommateurs documentaires

| Producteur | Artefacts | Format · chemin | Provenance disponible |
|---|---|---|---|
| ArchiMetrics `report`/`all` | relevé, rapport | `metrics.json` (`metrics/1`), `history.json`, `README.md` et pages `*.md`, `uml/*.md`, `svg/*` · `<root>/.archimetrics/` ou branche `metriques` [CONSTAT `src/report/index.mjs:2-3,44-50`] | `date`, `commit` (court, `null` hors Git), `tool` ; pas d'empreinte de contenu [CONSTAT `README.md:157`] |
| ArchiMetrics `diff` | écart de deux relevés | `metrics-diff.json` (`metrics-diff/1`), `metrics-diff.md`, `avant.json`, `apres.json` · `--out` [CONSTAT `src/diff-cli.mjs:84-88`] | références `--base`/`--head`, avertissement de config (D-020) |
| ArchiMetrics `review` | revue | `review.json` (`review/1`), `review.md` · `.archimetrics/review/` [CONSTAT `src/review/cli.mjs:65-68`] | `date`, changement, modèle, consigne |
| ArchiMetrics `contexte` | paquet de code | stdout Markdown ou JSON `contexte/1`, non persisté [CONSTAT `src/contexte/cli.mjs`] | aucune date (stable) ; lignes des cibles |
| ArchiMetrics `claude-md` | bloc de `CLAUDE.md` | fichier du dossier, entre balises [CONSTAT `src/contexte/claude-md.mjs:73`] | aucune date |
| ArchiMetrics `bench` | mesures | `bench/resultats.md` (versionné), `bench/resultats/` (ignoré) [CONSTAT `state.md:179`] | empreinte du banc |
| ArchiMetrics (manuel) | état et roadmap de chantier | `chantiers/evolution/{state,roadmap}.md`, `docs/AM-*-criteres.md` | Git |
| archi | fiches, runs, décisions, idées, études, contexte | `lots/*.md`, `runs/*.json` (`archi.run/1`), `ARCHI_*.md`, `idees/`, `etudes/`, `context/` (ignoré) | Git ; identifiants D-/AF-/AM- |
| ArchiForge | journaux, base dérivée, transcriptions | `.archiforge/*.jsonl`, `archi.sqlite`, `lancements/` | horodatage ; base reconstruite |
| Projets analysés | `CLAUDE.md`, README, specs | dans chaque dépôt du registre `archi:registry.json` | Git |

| Consommateur | Ce qu'il lit aujourd'hui |
|---|---|
| Session de lot (agent `claude -p`) | prompt ArchiForge : fiche, extraits AF-86, paquet `contexte` ; puis tout fichier par ses outils [CONSTAT `archiforge:src/sources/agent.js:287-307`] |
| Sous-agents (`chercheur`, `reviseur`) | exploration libre, conclusion courte (D-118) |
| Cockpit | entités archi, `metrics-diff.json` [CONSTAT `archiforge:src/cockpit/lot.js:49`] |
| `archi context`, `archi verify` | `state.md`, `roadmap.md`, `CLAUDE.md` des projets (champ `decouverte` de `archi:registry.json:24`) ; tests et diff |
| Auteur | rapports, cockpit, documents |

### 2.2 Mécanismes réutilisables

| Besoin du moteur | Existant | Classement |
|---|---|---|
| Lots, missions | fiches archi, bacs ArchiForge, `archiforge.fin/1` | **réutilisable** (point d'intégration) |
| Stockage | SQLite dérivée d'ArchiForge (reconstruite, `node:sqlite`) ; fichiers JSON d'ArchiMetrics | **à adapter** si DC-2 retient SQLite ; sinon fichiers |
| Inventaire de fichiers | `listAll`/`listCode` (`src/files.mjs`), découverte (`src/discover/`), Git en lecture (`src/git.mjs`) | **réutilisable** |
| Exclusions et secrets | `src/review/exclude.mjs` | **réutilisable** tel quel (à extraire si partagé) |
| Estimation de jetons | `tokens()` (`src/contexte/model.mjs:12`) et `contexte.js:66` d'ArchiForge, deux copies de la même règle | **réutilisable**, à unifier et à marquer « estimation » |
| Assemblage budgété | `buildPaquet` (code) ; `extraitsEtEtat` (AF-86) | **à adapter** (généraliser aux documents) |
| Recherche | recherche d'entités du cockpit ; Jaccard des titres | **à construire** pour le contenu |
| Découpage en passages | aucun pour le Markdown | **à construire** |
| Validation de contrats | `src/schema.mjs` | **réutilisable** |
| LLM | `src/llm/` (local par défaut, D-007) ; ArchiRouteur sans code | **à expérimenter** (phase #3) |
| Interface | `ONGLETS` et `ModuleOnglets` du cockpit | **à adapter** (#9) |

## 3. Contraintes

- **Isolation par projet.** Aucune décision validée ne porte sur l'isolation entre projets [CONSTAT, sous-agent :
  aucune occurrence dans l'index de `archi:ARCHI_DECISIONS.md`]. Le registre `archi:registry.json` donne un `chemin`
  par projet [CONSTAT `archiforge:src/sources/registre.js:5`]. **Reco** : `project_id` est obligatoire sur tout
  artefact, et un paquet ne mêle jamais deux projets sans sélection explicite.
- **Confidentialité.**
  - [CONSTAT `state.md:175`] D-034 : scribe est privé ; aucun de ses extraits n'est versionné dans ArchiMetrics, qui est public.
  - [INTERPRÉTATION] Un index ou un manifeste qui recopie des passages hérite de la confidentialité de sa source. Il ne doit donc pas être versionné dans un dépôt public.
  - **Reco** : l'index et les manifestes vont dans un dossier ignoré par Git (`.archimetrics/` ou `.archiforge/`), et les manifestes versionnés portent des références, pas des extraits.
- **LLM et réseau.**
  - [CONSTAT, sous-agent] D-007 (validée) : local par défaut, distant sur opt-in journalisé.
  - [CONSTAT, sous-agent] Règle 6 de `archi:CLAUDE.md` : aucun envoi à un LLM distant sans demande.
  - [CONSTAT `archiforge:src/sources/agent.js:18`] Le paquet part de toute façon vers `claude -p`, qui est distant.
  - [INTERPRÉTATION] Le moteur choisit donc ce qui sort de la machine. Sa liste d'exclusion de secrets est une garantie de sécurité, pas un confort.
- **Injection par documents.**
  - [CONSTAT, sous-agent] Aucun garde-fou d'ArchiForge ne traite le contenu comme donnée.
  - [CONSTAT `archiforge:src/sources/agent.js:18`] L'agent a tous les droits (`--dangerously-skip-permissions`).
  - [INTERPRÉTATION] Un extrait malveillant injecté dans un paquet aurait donc un effet réel.
  - **Reco** : le paquet encadre chaque extrait (balises, source, empreinte) et le présente comme donnée citée, sur le modèle du bloc `<pasted_content>` des sessions. Il n'exécute ni n'interprète aucun contenu.
- **Permissions.**
  - [CONSTAT `src/git.mjs:7`] Git d'ArchiMetrics en lecture seule.
  - [CONSTAT `archiforge:src/cockpit/serveur.js:316-318`] Cockpit protégé par contrôle du Host, de l'Origin et un jeton.
  - **Reco** : le moteur lit les sources et n'écrit que dans son dossier de cache.
- **Conventions.**
  - Seuils ArchiMetrics : 400 lignes par fichier, 60 par fonction, cyclomatique 15.
  - [CONSTAT, sous-agent] D-121 : `CLAUDE.md` ≤ 2 ko.
  - [CONSTAT `chantiers/evolution/roadmap.md:56`] Tests sans réseau.
  - JavaScript, pas de TypeScript (#2 § 15).
  - Aucune dépendance npm sans décision.
- **Limites d'accès constatées.**
  - `gh` est absent du poste de session [CONSTAT] : les issues ont été lues par l'API publique.
  - Les autres dépôts du registre n'ont pas été parcourus.
  - [À VÉRIFIER] La taille réelle du corpus : nombre et poids des `.md` par projet.
  - [À VÉRIFIER] L'accès réel aux modèles Claude listés par ArchiRouteur.

## 4. Cible

### 4.1 Architecture proposée

```
sources (fichiers suivis, artefacts ArchiMetrics, archi)
   │  adaptateurs de producteur (un par producteur : déclare types, chemins, provenance)
   ▼
Registre d'artefacts ── calculé à la demande, cache invalidé par empreinte (content_hash)
   │
   ▼
Indexeur ── sections Markdown / JSON par chemin de clé / code par export (réutilise signatures)
   │
   ▼
Recherche lexicale ── score explicable (termes, titre, chemin, identifiants D-/AF-/AM-, lot, fraîcheur)
   │
   ▼
Assembleur ── sélection explicite prioritaire, profil, budget → paquet + manifeste
   │
   ▼
Consommateurs : prompt de session (ArchiForge), CLI, onglet Documents (#9), autres agents
```

[INTERPRÉTATION] Ce découpage reprend #2 § 4.1, 4.3, 4.4 et 4.5. Le graphe de provenance (§ 4.2) et la synthèse (§ 4.6)
deviennent des extensions : la V1 porte la provenance *dans* le manifeste (source, empreinte, lignes) sans graphe
persistant.

### 4.2 V1 minimale

1. **Inventaire** des sources déclarées d'un projet. [HYPOTHÈSE] La V1 porte sur les `.md` suivis par Git, les
   relevés ArchiMetrics de `.archimetrics/`, et les fiches et décisions d'archi du projet. Chaque artefact reçoit
   `artifact_id` (chemin normalisé + projet), `producer_id`, `artifact_type`, `source_path`, `source_commit`,
   `content_hash`, `size_bytes`, `token_estimate` et `freshness`.
2. **Découpage** par titres Markdown, avec les lignes de début et de fin. JSON : par clé de premier niveau. Code :
   délégué à `archimetrics contexte`.
3. **Recherche lexicale** déterministe : normalisation, pondération titre > chemin > corps, bonus pour un identifiant
   cité par la fiche, score décomposé dans la sortie.
4. **Assemblage** : sélections explicites jamais retirées (dépassement signalé), puis résultats classés jusqu'au
   budget. Toute exclusion porte sa raison.
5. **Manifeste** JSON versionné, reproductible : aucune date dans le corps hachable, ordre fixe, comme `contexte/1`.
6. **Fraîcheur minimale** : `à jour` ou `modifiée`, par comparaison d'empreinte entre manifeste et source, plus
   `supprimée`.

### 4.3 Capacités différées, avec justification

| Capacité | Statut V1 | Justification |
|---|---|---|
| Graphe de provenance persistant | **différé** | Les références du manifeste (source, empreinte, lignes) suffisent pour la vérifiabilité et l'invalidation d'un paquet. Le graphe ne sert qu'avec des artefacts dérivés de dérivés (synthèses), absents en V1 [INTERPRÉTATION]. |
| Synthèses persistantes | **différé** (#3) | Elles exigent un LLM et une invalidation. D-086 diffère déjà la délégation à Qwen. Le banc AM-4 montre un Qwen 4B à faible rappel (`state.md:242-247`). |
| Détection de contradictions | **différé** | Elle n'est fiable que sémantiquement. En V1 : signalement manuel possible via un champ du manifeste, sans détection. |
| LLM local | **expérience** (#3) | ArchiRouteur n'a pas de code. Le matériel (4 Go de VRAM, `state.md:254`) borne le modèle. Le chemin normal doit fonctionner sans LLM (#2 § 3.3). |
| Base de données nouvelle, FTS, embeddings | **différé** | [HYPOTHÈSE] Le corpus d'un projet tient en mémoire (quelques centaines de `.md`). À mesurer en #4 avant d'indexer. |
| Tokeniseur réel | **différé** | Aucun en place. L'estimation à 4 caractères par jeton reste marquée `estimation` (#2 § 6). |
| Sources externes, non versionnées | **différé** | Hors des sources de vérité Git ; elles posent la confidentialité et la fraîcheur. |

### 4.4 Contrats et modèle de données candidats (logiques, sans structure physique imposée)

- **`dce.artifact/1`** : `artifact_id`, `project_id`, `producer_id`, `artifact_type`, `title`,
  `source` (`{ path | uri, commit|null, versioned: bool }`), `content_hash` (sha256), `size_bytes`,
  `token_estimate`, `generated_at|null`, `generator_version|null`, `freshness`
  (`à_jour | modifiée | supprimée | inconnue`), `metadata_version`. On distingue `kind: physique | virtuel` (un
  paquet est virtuel tant qu'il n'est pas matérialisé).
- **`dce.passage/1`** : `artifact_id`, `section` (chemin de titres), `lines` `[début, fin]`, `content_hash`,
  `token_estimate`.
- **`dce.search-result/1`** : `passage`, `score`, `raisons` (`[{ critère, poids, valeur }]`), `freshness`.
- **`dce.context-pack/1`** (manifeste) : `mission` (`lot`, `objectif`, `projet`), `profil`, `engine_version`,
  `params`, `budget` (`demandé`, `estimé`, `mesuré|null`, `unité: estimation-4c | tokeniseur:<nom>`),
  `inclus[]` (passage, raison, explicite: bool), `exclus[]` (passage, raison : `budget | doublon | score | secret`),
  `depassements[]`, `par_categorie`.
- **Producteur** : un adaptateur déclare `producer_id`, ses types et comment lire `commit` et `generated_at`. Le
  registre ne connaît pas les chemins internes d'un producteur (#2 § 3.1).

[INTERPRÉTATION] Ces contrats suivent la convention `outil.nom/N` et la règle de compatibilité d'ArchiMetrics. L'espace
de noms `dce.` est un exemple : il dépend de DC-1.

## 5. Suite

### 5.1 Risques

| Risque | Effet | Parade |
|---|---|---|
| Moteur logé dans ArchiMetrics par commodité | contredit #2 § 3.1 (« pas une fonctionnalité interne à ArchiMetrics ») | DC-1 ; à défaut, module isolé avec des contrats sans dépendance vers `src/metrics` |
| Trois assembleurs parallèles (AF-86, `contexte`, DCE) | duplication, règles de jetons divergentes | la V1 remplace ou absorbe AF-86 ; `contexte` devient un adaptateur |
| Fuite d'extraits privés dans un dépôt public | confidentialité (D-034) | cache ignoré par Git, manifestes par référence |
| Injection par document vers un agent sans restriction | action non voulue dans le bac | encadrement des extraits, interdit d'exécution, sources limitées au registre |
| Gain en jetons sans gain de qualité | fausse amélioration | #4 avant et après #8, avec un critère de qualité (cadre AM-10) |
| Estimation de jetons erronée | budget dépassé côté modèle | marquer `estimation` ; marge ; tokeniseur plus tard |
| Statuts divergents archi et `state.md` | décisions sur un état faux | Reco du § 1.4 |

### 5.2 Dépendances

- #6 (contrats) dépend de DC-1, DC-2 et DC-3.
- #7 dépend de #6. #8 dépend de #6 et #7.
- #4 : base mesurable dès maintenant (prompts AF-86 et `contexte` actuels), comparaison après #8.
- #9 dépend de #6, de #8 et de DC-4.
- #3 dépend de #4, d'ArchiRouteur R-1 ou de `src/llm/`, et de D-007.

### 5.3 Décisions à arbitrer par l'auteur

Les options sont décrites ; aucune n'est tranchée par ce lot. Les recommandations sont de simples avis.

- **DC-1 · Dépôt hôte du moteur** (bloquante pour #6).
  - (a) module de `src/` d'ArchiMetrics ;
  - (b) nouveau dépôt ou paquet dédié, consommé par ArchiForge et ArchiMetrics ;
  - (c) dans ArchiForge.

  Reco : (b) à terme. En V1, (a) dans un dossier isolé (`src/documents/`), sans import de `src/metrics`, est le
  plus court : outillage, tests et contrats y sont déjà. Le principe § 3.1 de #2 pèse contre (a) durable.
- **DC-2 · Persistance de l'inventaire** (bloquante pour #6 et #7).
  - (a) aucune : calcul à la demande, cache JSON invalidé par empreinte ;
  - (b) `node:sqlite`, comme ArchiForge (Node ≥ 22.13, alors qu'ArchiMetrics est en Node ≥ 20) ;
  - (c) base dédiée.

  Reco : (a) en V1, (b) si #4 montre un coût de calcul gênant.
- **DC-3 · Sources de la V1** (bloquante pour #7). Le § 4.2 propose : `.md` suivis par Git, relevés ArchiMetrics,
  fiches et décisions d'archi. À confirmer, notamment l'inclusion d'archi, qui est un autre dépôt, et des projets
  privés.
- **DC-4 · Dépôt de l'onglet Documents (#9)** (bloquante pour #9).
  - (a) cockpit d'ArchiForge, onglet ajouté à `ONGLETS` (`archiforge:ui/src/logique/grille-lot.js:131`) ;
  - (b) une page du rapport ArchiMetrics.

  Reco : (a). Le cockpit est la seule interface des lots, et le moteur lui fournit une API ou une CLI JSON.
- **DC-5 · Place d'AF-86 et de `contexte`** (non bloquante pour #6).
  - (a) le moteur les absorbe ;
  - (b) ils coexistent, le moteur s'ajoutant au prompt.

  Reco : (a) après #4.
- **DC-6 · Statuts** (non bloquante). Mettre à jour `state.md`, la fiche AM-5, `status.json` et la roadmap d'archi
  pour AM-10 et AM-11 (§ 1.4).

### 5.4 Ordre de construction et découpage en lots

| Ordre | Issue | Lot proposé | Contenu | Taille [HYPOTHÈSE] |
|---|---|---|---|---|
| 0 | — | arbitrages | DC-1 à DC-4 sur ce rapport | — |
| 1 | #4 (base) | mesure initiale | 3 à 5 missions réelles : jetons des prompts actuels (AF-86 + `contexte`) et informations critiques attendues, définies avant les essais | 1 lot court |
| 2 | #6 | contrats | schémas `artifact`, `passage`, `search-result`, `context-pack` ; ADR ; tests de schéma | 1 lot |
| 3 | #7 | inventaire | adaptateurs ArchiMetrics et Markdown, empreintes, fraîcheur, CLI `inventaire --json` | 1 lot |
| 4 | #8 | recherche et assemblage | sections, classement explicable, budget, manifeste, CLI `paquet` ; branchement en option dans le prompt d'ArchiForge | 1 à 2 lots |
| 5 | #4 (comparaison) | mesure comparée | A (actuel) contre B (déterministe), qualité et volume | 1 lot |
| 6 | #9 | onglet Documents | consultation, sélection, aperçu du paquet, dans le dépôt fixé par DC-4 | 1 à 2 lots |
| 7 | #3 | LLM local | synthèse à la demande contre synthèse persistante, sous condition du résultat de 5 | expérience |

[INTERPRÉTATION] La mesure initiale (#4) passe avant #6 : elle fixe ce qu'il faut battre, et ne dépend d'aucun code
nouveau.

## 6. Synthèse des classements

| Classement | Éléments |
|---|---|
| **Existant** | contrats versionnés d'ArchiMetrics ; `contexte` et son budget ; AF-86 (8 k) ; base SQLite dérivée et recherche d'entités d'ArchiForge ; `src/llm/` local ; exclusion des secrets ; Git en lecture seule |
| **Réutilisable** | `src/files.mjs`, `src/discover/`, `src/git.mjs`, `src/schema.mjs`, `src/review/exclude.mjs`, `tokens()`, `signatures` ; fiches archi comme missions ; registre `archi:registry.json` |
| **À adapter** | `buildPaquet` et `extraitsEtEtat` → assembleur documentaire ; `ONGLETS` du cockpit → onglet Documents ; règle de jetons unifiée |
| **À construire** | registre d'artefacts, découpage Markdown, recherche lexicale, manifeste `context-pack`, fraîcheur |
| **À expérimenter** | synthèses et LLM local (#3), tokeniseur réel, base ou FTS si le corpus l'exige, détection de contradictions |
