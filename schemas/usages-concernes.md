# Schéma `archimetrics.usages-concernes/1` — candidats concernés par une idée ou un cas d'usage, selon le LLM local (AM-22, D-156 (a))

Rendu par `archimetrics usages-concernes <entree.json | -> --json` ([src/usages/cli.mjs](../src/usages/cli.mjs)).
L'entrée est `archiforge.liens-locaux/1`, construite par ArchiForge (AF-133). Le schéma de la réponse du modèle est
`REPONSE` dans [src/usages/schema.mjs](../src/usages/schema.mjs) ; il est passé à Ollama (`format`), validé par
`src/schema.mjs`, puis par le contrôle de cohérence avec les candidats.

## Entrée `archiforge.liens-locaux/1`

```json
{
  "schema": "archiforge.liens-locaux/1",
  "sens": "cas",
  "source": { "id": "cas-noter-une-idee", "titre": "L'utilisateur note une idée", "texte": "…", "modules": ["src/cockpit/idees.js"] },
  "candidats": [
    { "ref": "20261201-1500-agent-idees", "sorte": "idee", "titre": "Agent idées", "resume": "Il faut pouvoir noter les idées depuis la console…" },
    { "ref": "AF-133", "sorte": "lot", "titre": "Recherche par LLM local…", "resume": "…" }
  ]
}
```

| Champ | Règle (refus : code 2, raison nommée sur la sortie d'erreur) |
|---|---|
| `schema` | facultatif ; s'il est présent, `archiforge.liens-locaux/1` |
| `sens` | `idee` (une idée notée → candidats `cas`) ou `cas` (un cas d'usage → candidats `idee` ou `lot`) ; autre valeur : refus |
| `source.id`, `source.titre` | requis |
| `source.texte` | facultatif ; borné à 1 200 caractères dans le prompt |
| `source.modules` | facultatif (AF-132) : liste de chemins, cités dans le prompt |
| `candidats` | 1 à 200 ; au-delà, refus (à ArchiForge de préfiltrer) |
| `candidats[].ref` | requise, unique (double : refus) |
| `candidats[].sorte` | doit aller avec le sens (sinon refus) |
| `candidats[].titre` | requis |
| `candidats[].resume` | facultatif ; 300 caractères au plus (au-delà : refus ; à ArchiForge de résumer) |

## Avis rendu (code 0)

```json
{
  "schema": "archimetrics.usages-concernes/1",
  "statut": "ok",
  "source": "cas-noter-une-idee",
  "sens": "cas",
  "modele": "qwen3:4b-instruct-2507-q4_K_M",
  "dureeMs": 9120,
  "essais": 1,
  "propositions": [
    { "ref": "20261203-1338-refus-idee-voisine-au-co", "raison": "Le refus d'une idée voisine bloque la notation d'une idée au cockpit." }
  ]
}
```

| Champ | Sens |
|---|---|
| `source`, `sens` | recopiés de l'entrée |
| `modele` | le modèle Ollama interrogé |
| `dureeMs` | durée de l'appel, réessais compris |
| `essais` | nombre d'appels au modèle (1 + réessais utilisés) |
| `propositions` | candidats concernés, du plus au moins pertinent (ordre du modèle), 10 au plus (le surplus est coupé) ; liste vide : rien ne concerne la source, c'est un avis valide |
| `propositions[].ref` | une `ref` des candidats, sans double |
| `propositions[].raison` | une phrase non vide : le besoin ou le code commun |

Contrôle de cohérence (`controle` dans `src/usages/schema.mjs`) : une `ref` absente des candidats, une `ref` en double ou
une raison vide rejettent la réponse ; les erreurs sont rendues au modèle (`--retries`, 2 par défaut), puis `invalide`.

## Repli (code 3)

```json
{ "schema": "archimetrics.usages-concernes/1", "statut": "indisponible", "raison": "ollama (http://127.0.0.1:11434) : connect ECONNREFUSED 127.0.0.1:11434" }
```

- `indisponible` : Ollama absent, modèle absent, délai (`--delai`) dépassé.
- `invalide` : réponse hors schéma ou incohérente après les réessais ; porte aussi `essais`.

Jamais de repli distant : le fournisseur est Ollama sur la boucle locale, `--allow-remote` est refusé (code 2).

## Banc `archimetrics.usages-concernes-banc/1`

`archimetrics usages-concernes --banc <dossier> --json` : pour chaque `<nom>.entree.json` du dossier, l'avis est
comparé à `<nom>.attendu.json` (`{ "attendues": [ref], "exclues": [ref] }`).

```json
{
  "schema": "archimetrics.usages-concernes-banc/1",
  "modele": "qwen3:4b-instruct-2507-q4_K_M",
  "rappel": 0.8, "trouvees": 8, "attendues": 10, "fauxPositifs": 1, "exclues": 18,
  "dureeMs": 120000, "dureeMoyenneMs": 20000,
  "fixtures": [
    { "nom": "…", "sens": "cas", "source": "…", "candidats": 100, "contexte": 16384, "statut": "ok", "dureeMs": 40000,
      "attendues": 3, "exclues": 4, "trouvees": ["…"], "manquees": [], "fauxPositifs": [], "essais": 1, "propositions": [] }
  ]
}
```

`contexte` : la fenêtre (`num_ctx`) demandée à Ollama pour cette entrée. Code 3 si aucune fixture n'a reçu d'avis ;
une fixture irrecevable arrête le banc (code 1).
