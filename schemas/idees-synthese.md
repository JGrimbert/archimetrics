# Schéma `archimetrics.idees-synthese/1` — avis du LLM local sur un dossier d'idées voisines (AM-20, D-131 (b), étape 2)

Rendu par `archimetrics idees-synthese <dossier.json | -> --json` ([src/idees/cli.mjs](../src/idees/cli.mjs)). L'entrée
est un dossier `archi.idee-dossier/1` (`archi idee rassembler <id> --json`, F-36). Le schéma de la réponse du modèle
est `REPONSE` dans [src/idees/schema.mjs](../src/idees/schema.mjs) ; il est passé à Ollama (`format`) et validé par
`src/schema.mjs`, puis par le contrôle de cohérence avec le dossier.

## Avis rendu (code 0)

```json
{
  "schema": "archimetrics.idees-synthese/1",
  "statut": "ok",
  "pivot": "20261203-0346-remplissage-du-budget-au",
  "modele": "qwen3:4b-instruct-2507-q4_K_M",
  "dureeMs": 8120,
  "essais": 1,
  "paires": [
    { "a": "<pivot>", "b": "<voisine>", "verdict": "même-sujet", "raison": "même défaut, même proposition" }
  ],
  "groupe": ["<voisine>"],
  "titre": "Titre de l'idée fusionnée",
  "texte": "Texte fusionné, prêt à corriger.",
  "ancrages": ["src/a.mjs:12"],
  "questions": ["Ce que l'auteur doit trancher"]
}
```

| Champ | Sens |
|---|---|
| `paires[]` | une paire par voisine en principe (`a` le pivot, `b` la voisine, ordre libre) ; `verdict` : `même-sujet` (fondre ne perd rien), `liés` (sujets voisins mais distincts), `distincts` ; `raison` : une phrase |
| `groupe` | ids jugés du même sujet que le pivot (voisines ; le pivot y est toléré) |
| `titre`, `texte` | l'idée fusionnée du pivot et du groupe, à corriger par l'auteur |
| `ancrages` | références retenues parmi les `ancrages[].ref` du dossier (pivot et voisines) |
| `questions` | ce que l'auteur doit trancher (liste éventuellement vide) |
| `pivot`, `modele`, `dureeMs`, `essais` | ajoutés par archimetrics : id du pivot, modèle, durée totale, nombre d'appels (1 + réessais utilisés) |

**Rejet** (la réponse repart au modèle avec les erreurs, `--retries` fois, 2 par défaut) : JSON illisible, champ manquant
ou en trop, verdict hors des trois valeurs, **id** (`paires[].a`, `paires[].b`, `groupe[]`) absent du dossier, paire d'un
id avec lui-même, **ancrage** absent du dossier.

## Repli (code 3)

```json
{ "schema": "archimetrics.idees-synthese/1", "statut": "indisponible", "raison": "ollama (http://127.0.0.1:11434) : appel impossible …" }
{ "schema": "archimetrics.idees-synthese/1", "statut": "invalide", "raison": "réponse invalide après 3 essai(s) : …", "essais": 3 }
```

- `indisponible` : Ollama injoignable, réponse HTTP en erreur, délai (`--delai`, 180 000 ms par défaut) dépassé.
- `invalide` : aucune réponse valide après les réessais ; `raison` cite les erreurs du dernier essai.
- Jamais de repli distant : le fournisseur est Ollama sur la boucle locale ; `--allow-remote` est refusé (code 2).

Code 2 : usage, dossier illisible ou d'un autre schéma (rien n'est appelé).

## Banc : `archimetrics.idees-synthese-banc/1`

`archimetrics idees-synthese --banc <dossier> --json` : `{ schema, modele, justes, total, part, dureeMs, dureeMoyenneMs,
dossiers: [{ nom, pivot, statut, dureeMs, justes, total, verdicts: [{ id, attendu, verdict, juste }], essais?, titre?,
texte?, questions?, raison? }] }`. Code 0 si un dossier au moins a été synthétisé, 3 sinon. Voir
[docs/idees-synthese.md](../docs/idees-synthese.md).
