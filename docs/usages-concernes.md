# `archimetrics usages-concernes` — liens proposés par le LLM local (AM-22, D-156 (a))

D'une idée notée vers ses cas d'usage, d'un cas d'usage vers ses idées et ses lots : un petit modèle local reçoit la
source et une liste de candidats, et rend ceux qui sont concernés, chacun avec sa raison. C'est un **avis non
bloquant** ; rien ne part hors de la machine. ArchiForge l'appelle dans AF-133 et se replie sur l'impact déterministe
d'AF-116 si la commande manque ou rend le code 2 ou 3.

## Usage

```
archimetrics usages-concernes <entree.json | -> [--json] [--model <m>] [--delai <ms>] [--retries <n>]
archimetrics usages-concernes --banc test/fixtures/usages/ [--json] [--model <m>] [--delai <ms>] [--retries <n>]
```

- Entrée `archiforge.liens-locaux/1`, sortie `archimetrics.usages-concernes/1` : [schemas/usages-concernes.md](../schemas/usages-concernes.md).
- `--model` : par défaut `qwen3:4b-instruct-2507-q4_K_M` (D-007) ; `--delai` : 180 000 ms par appel ; `--retries` : 2.
- Codes : 0 avis (liste vide comprise) ; 2 usage, entrée illisible ou refusée (raison nommée), `--allow-remote` ;
  3 repli `indisponible` ou `invalide`.

## Fonctionnement

1. Contrôle de l'entrée (`erreursEntree`, `src/usages/schema.mjs`) : sens, sortes, refs uniques, 1 à 200 candidats,
   résumés de 300 caractères au plus. Résumer et préfiltrer revient à ArchiForge.
2. Prompt court (`src/usages/prompt.mjs`) : la source (titre, texte borné à 1 200 caractères, modules), puis une ligne
   `ref · titre · resume` par candidat ; consigne : « même besoin ou même code ; un mot commun ne suffit pas ».
3. Fenêtre de contexte : Ollama tronque **sans le dire** un prompt plus long que sa fenêtre (4 096 jetons par défaut,
   constaté le 2026-12-05 par `/api/ps`). `num_ctx` est donc réglé d'après la taille du prompt (≈ 3 caractères par
   jeton + 1 024), par paliers de 4 096, entre 4 096 et 32 768. Une liste de 100 candidats demande 12 288 jetons.
4. Appel `completeJson` (schéma `REPONSE` passé à Ollama, contrôle des refs, réessais), puis sortie triée dans l'ordre
   du modèle (le plus concerné d'abord), coupée à 10 propositions.

## Limites

- **Boucle du modèle** : au banc du 2026-12-05, sur deux fixtures de sens `idee` à 4 candidats, le modèle a écrit une
  `raison` sans fin (plus de 300 s, puis `fetch failed`). La sortie est bornée à 1 536 jetons (`num_predict`,
  `src/usages/cli.mjs`) : la réponse coupée est rejetée (JSON illisible), réessayée, puis rendue `invalide` (code 3).
- Le modèle de 4 B paramètres juge sur les titres et résumés : un résumé pauvre donne un avis pauvre. Les `modules`
  d'AF-132 sont la piste pour fonder l'avis sur le code.
- L'ordre des propositions est celui du modèle, sans score ; il n'est pas vérifié.
- La durée croît avec le nombre de candidats (prompt plus long, fenêtre plus grande, rechargement du modèle si la
  fenêtre change) : voir le banc.
- Le texte des idées et des cas est une donnée dans le prompt ; une consigne qu'il contiendrait n'est pas filtrée.

## Banc

`test/fixtures/usages/` : 6 fixtures construites le 2026-12-05 à partir d'archi (idées `notée` ou `fiche`, lots
`prévu`, titres et premiers 280 caractères du corps). Les deux cas d'usage d'AF-130 n'existant pas encore dans archi,
leur titre et leur texte reprennent l'idée 20261205-1431 et la fiche AF-130 ; deux cas fictifs sans rapport (facture
PDF, thème sombre) servent de leurres.

| Fixture | Sens | Candidats | Attendues | Exclues |
|---|---|--:|---|---|
| `cas-noter-une-idee` | cas | 17 idées | 20261201-1500, 20261203-1338, 20261203-1029-faux-positifs | Qwen 4, typecheck du bac, aiguillage de « lot cadre », `suites.json` |
| `cas-noter-un-use-case` | cas | 17 idées + 7 lots | AF-130, AF-133, 20261205-1431, 20261204-2050 | les 4 mêmes, AF-65, AF-42 |
| `idee-refus-voisine` | idee | 4 cas | cas « noter une idée » | 2 cas fictifs |
| `idee-faux-positifs-titres` | idee | 4 cas | cas « noter une idée » | 2 cas fictifs |
| `idee-qwen-4-hors-sujet` | idee | 4 cas | — | les 4 cas |
| `cas-noter-une-idee-100` | cas | 100 idées | comme `cas-noter-une-idee` | idem |

Le banc rend, par fixture et en tout, le rappel (attendues trouvées), les exclues proposées (faux positifs) et la
durée. Un candidat ni attendu ni exclu n'est pas noté. Résultat de l'exécution réelle : `docs/AM-22-criteres.md`.
