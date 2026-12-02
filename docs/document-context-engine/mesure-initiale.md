# Mesure initiale des paquets de contexte actuels (AM-12)

Base de référence que le moteur documentaire (issue JGrimbert/archimetrics#8) devra battre, mesurée avant tout code
nouveau (rapport d'AM-11, `cadrage.md` § 5.4, ordre 1 ; D-127). Aucun seuil de réduction n'est fixé ici.

- Corpus et attentes, écrits avant les mesures : `mesures/corpus.md` (commit `2eb9c97`).
- Résultats détaillés : `mesures/resultats.md` (commit `bbb7370`).
- Scripts de mesure : `mesures/annexe-scripts.md`.

## 1. En bref

- **[CONSTAT] Le paquet `archimetrics contexte` n'a jamais été joint.** Dans les trois sessions qui l'appelaient
  (AM-9, AM-11, AF-94), ArchiForge l'a demandé sur toutes les entrées sans joker du périmètre, dont un `.md`, et
  `contexte` a refusé (« ni fichier ni symbole exporté ») [CONSTAT `archiforge:.archiforge/lancements/*.json`, champ
  `contexte.statut = "echec"`]. La configuration A réelle est donc : consignes + fiche + extraits AF-86.
- **[CONSTAT] Le prompt d'ArchiForge pèse 1,8 à 3,9 k jetons estimés**, soit 6 à 10 % des 29 à 38 k jetons réels du
  premier tour ; le reste est l'amorce de Claude Code [INTERPRÉTATION].
- **[CONSTAT] Les sessions consomment 1,3 à 9,3 M jetons réels d'entrée** (cache compris). Le prompt initial, relu à
  chaque appel, n'en explique qu'environ 3 à 5 % [INTERPRÉTATION, calcul prompt × appels].
- **[CONSTAT] Informations critiques** : le critère de réussite défini d'avance n'est tenu que pour 1 mission sur 4
  (AF-94) en A ; il le serait pour 2 sur 4 avec le paquet de code (A′). La mission documentaire (AM-11) n'a presque
  rien : 5 informations critiques sur 7 manquent, et aucun outil actuel ne peut les fournir.
- **[INTERPRÉTATION] Ce qu'il faut battre** n'est donc pas un gros paquet à réduire, mais un paquet **trop pauvre**
  pour les missions documentaires et **non borné** pour les périmètres larges (A′ d'AF-94 : 25 k jetons, budget non
  tenu, `gestes.js` retiré).

## 2. Protocole reproductible

### 2.1 État des sources

| Source | Dépôt et commit | Rôle |
|---|---|---|
| Fiches des lots (attentes) | archi `afe6de2` (`lots/AM-8.md`, `AM-9.md`, `AM-11.md`, `AF-94.md`) | corpus |
| Runs | archi `afe6de2` (`runs/archimetrics-AM-8-20261127-0808.json`, `…AM-9-20261202-1353.json`, `…AM-11-20261202-2359.json`, `archiforge-AF-94-20261202-2305.json`) | jetons réels par session |
| `archi conso` | archi `afe6de2`, `node scripts/archi.mjs conso --depuis 2026-11-27 --json` | recoupement (Je) |
| Lancements | ArchiForge, `.archiforge/lancements/{AM-8-20261127-070839,AM-9-20261202-125351,AM-11-20261202-225942,AF-94-20261202-220602}.json` (ignorés par Git) | état du paquet, coût |
| Assemblage du prompt | ArchiForge `665c06c` (`src/sources/agent.js:279-307`, `src/sources/contexte.js:11-40`) | lecture des règles |
| Transcriptions | `~/.claude/projects/C--Users-33688-AppData-Local-Temp-archiforge-bacs-{AM-8-20261127-070837,AM-9-20261202-125347,AM-11-20261202-225938,AF-94-20261202-220557}/*.jsonl` (hors Git) | prompt réel, usage par appel |
| Sources au départ des lots | ArchiMetrics `a97a48a` (AM-8), `edb6b7d` (AM-9) ; ArchiForge `d42d657` (AF-94), extraites par `git archive <commit> \| tar -x` dans un dossier temporaire | paquet A′ |
| Outil de paquet | ArchiMetrics `fbf1839` (`bin/archimetrics.mjs contexte`) | paquet A′ |

Les commits de base sont ceux du champ `verification.diff.base` des runs.

### 2.2 Étapes et paramètres

1. Choisir 3 à 5 lots clos ayant un run et une transcription ; écrire et commiter `mesures/corpus.md` (attentes).
2. `node mesure.mjs <sortie> <id>=<transcription.jsonl>…` : prompt initial (premier message `user` contenant
   « Session lancée »), découpé en sections ; jetons estimés `ceil(car./4)` ; usage réel du premier appel ; somme des
   usages de la session, dédoublonnée par `message.id`.
3. `node outils.mjs <id>=<transcription.jsonl>…` : appels d'outils et fichiers lus par `Read`.
4. Lire le champ `contexte` des lancements ArchiForge (paquet joint ou non, raison).
5. Paquet A′ : `node <archimetrics>/bin/archimetrics.mjs contexte <cibles de code du périmètre> --budget 12000 --json
   --root <sources extraites au commit de base>` ; mesurer le `total` rendu et la longueur du JSON (estimée /4).
6. Relever chaque information critique de `corpus.md` dans le prompt (présente, partielle, manquante), par recherche
   de chaînes puis lecture ; même relevé en ajoutant le paquet A′.
7. Recouper les jetons réels de la session avec `R.jetons` et les Je d'`archi conso`.

Aucun LLM n'est appelé ; tout est lecture de fichiers ; rien n'est écrit hors du dossier temporaire et du périmètre.

## 3. Résultats par mission

Les tableaux complets sont dans `mesures/resultats.md` ; synthèse :

| Mission | Prompt A (est.) | 1er tour (réel) | Session, entrée + cache (réel) | Infos critiques A (P / p / ✗) | Critère A | Critère A′ | Paquet A′ (est.) |
|---|---|---|---|---|---|---|---|
| M1 AM-8 (code) | 1 778 | 29 458 | 5 588 528 | 5 / 1 / 1 | non | non | 9 356 |
| M2 AM-9 (code court) | 2 352 | 30 634 | 1 317 261 | 4 / 1 / 1 | non | oui | 8 088 |
| M3 AM-11 (documentaire) | 1 940 | 30 157 | 4 012 032 + 2 101 972 (sous-agents) | 0 / 2 / 5 | non | non | — |
| M4 AF-94 (API + UI) | 3 902 | 37 736 | 9 314 602 | 4 / 4 / 0 | oui (réserve) | oui (tronqué) | 27 881, tronqué à ≤ 15 000 |

Constats par mission :
- **M1** [CONSTAT P, L] lot antérieur à AF-86 et à AF-12 : la fiche seule portait les faits ; les seuils
  ArchiMetrics manquaient (absents des consignes de l'époque). La session a lu `src/analyze/script.mjs` elle-même.
- **M2** [CONSTAT T] la session a lu exactement les trois cibles que le paquet A′ aurait fournies : c'est la mission
  où le paquet de code aurait le mieux servi [INTERPRÉTATION]. Seul le test à imiter manquait en A.
- **M3** [CONSTAT P] les extraits AF-86 se réduisent à l'état Git (aucun fichier du périmètre n'existait) ; le
  besoin était hors du dépôt (ArchiForge, archi, ArchiRouteur, issues). Deux sous-agents ont fait la recherche ; leur
  consommation (≈ 2,1 M jetons d'entrée réels) échappe au run et à `archi conso`.
- **M4** [CONSTAT P] la fiche, très documentée (constats avec lignes), et quatre extraits AF-86 tenaient le critère :
  c'est la fiche, pas un outil, qui a fait le paquet [INTERPRÉTATION]. Le paquet A′ dépasse le budget sans pouvoir
  couper les cibles, et retire `gestes.js`, information critique I3.

## 4. Limites de la notation de qualité

- **Grille écrite par le même agent que la mesure**, d'après les fiches seules ; aucune relecture indépendante.
  [À VÉRIFIER] un réviseur pourrait noter autrement « partielle » contre « présente ».
- **Présence ≠ utilité** : une information présente peut être ignorée, une information manquante peut être
  retrouvée en un appel. La grille ne mesure pas l'effet sur la réussite du lot (les 4 lots ont été validés).
- **Recherche de chaînes puis lecture** : sensible à la formulation ; une paraphrase peut échapper à la recherche.
- **Critère de réussite binaire** par mission, avec seuils choisis a priori ; pas de pondération entre informations.
- **Missions déjà menées** : les fiches ont été écrites en connaissant le dépôt ; les informations critiques sont
  en partie celles que la fiche citait déjà, ce qui avantage A [INTERPRÉTATION].
- **A′ est contrefactuel** : outil d'aujourd'hui (`fbf1839`) sur les sources d'hier ; la troncature d'ArchiForge à
  60 000 caractères est déduite (`archiforge:src/sources/contexte.js:13`), non rejouée.
- **Corpus de 4** : aucune conclusion statistique ; diversité recherchée, pas représentativité.

## 5. Limites de la mesure des jetons

- **Réel** = usage renvoyé par l'API et consigné par Claude Code ; il couvre système, outils, `CLAUDE.md` et prompt
  sans les séparer. La part du prompt dans le premier tour n'est connue que par estimation.
- **Estimé** = 4 caractères par jeton, sans tokeniseur ; l'écart au réel n'est pas mesuré ici [À VÉRIFIER : comparer
  l'écart entre `cache_creation` de deux sessions et l'écart de leurs prompts estimés].
- **Sous-agents** non comptés par les runs ni par `archi conso` (`archi:scripts/conso.mjs:7`) ; comptés à part ici.
- **Coût en dollars** de M3 : valeurs par lancement croissantes, probablement cumulées [HYPOTHÈSE].

## 6. Pour la mesure comparée (#4, après #8)

- Rejouer le § 2.2 sur le même corpus avec la configuration B ; relever les mêmes informations critiques ; comparer
  le prompt estimé, le premier tour réel et, si une session est relancée, la session réelle.
- [INTERPRÉTATION] La comparaison devra porter sur **la couverture des informations critiques à budget fixé**, plus
  que sur une réduction de jetons : A est déjà petit (≤ 4 k), et son défaut principal est ce qui manque.
