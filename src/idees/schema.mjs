// LE FORMAT DE LA SYNTHÈSE `archimetrics.idees-synthese/1` (AM-20, D-131 (b) étape 2) : le schéma de la réponse du modèle
// (sous-ensemble de `src/schema.mjs`, passé aussi à Ollama dans `format`) et le contrôle de cohérence avec le dossier :
// un id ou un ancrage absent du dossier rejette la réponse (le modèle n'invente rien). Voir schemas/idees-synthese.md.

export const SYNTHESE_SCHEMA = 'archimetrics.idees-synthese/1'
export const DOSSIER_SCHEMA = 'archi.idee-dossier/1'
export const VERDICTS = ['même-sujet', 'liés', 'distincts']

const str = { type: 'string' }
const strs = { type: 'array', items: str }

/** Le schéma JSON de la réponse attendue du modèle. */
export const REPONSE = {
  type: 'object',
  required: ['paires', 'groupe', 'titre', 'texte', 'ancrages', 'questions'],
  additionalProperties: false,
  properties: {
    paires: {
      type: 'array',
      items: {
        type: 'object',
        required: ['a', 'b', 'verdict', 'raison'],
        additionalProperties: false,
        properties: { a: str, b: str, verdict: { type: 'string', enum: VERDICTS }, raison: str },
      },
    },
    groupe: strs,
    titre: str,
    texte: str,
    ancrages: strs,
    questions: strs,
  },
}

/** Les membres d'un dossier : pivot d'abord, puis les voisines. */
export const membres = (dossier) => [dossier.pivot, ...(dossier.voisines ?? [])]

/** Les ids et les références d'ancrage connus du dossier. */
export function connus(dossier) {
  const ids = new Set(membres(dossier).map((m) => m.id))
  const ancrages = new Set(membres(dossier).flatMap((m) => (m.ancrages ?? []).map((a) => a.ref)))
  return { ids, ancrages }
}

/** Les erreurs de forme d'un dossier `archi.idee-dossier/1` (vide : lisible). */
export function erreursDossier(dossier) {
  if (!dossier || typeof dossier !== 'object') return ['dossier : objet JSON attendu']
  if (dossier.schema !== DOSSIER_SCHEMA) return [`dossier : schema « ${DOSSIER_SCHEMA} » attendu`]
  if (!dossier.pivot?.id) return ['dossier : pivot.id absent']
  if (!Array.isArray(dossier.voisines)) return ['dossier : voisines absent']
  return []
}

/**
 * Le contrôle de cohérence passé à `completeJson` : ids et ancrages pris dans le dossier, paires entre deux membres distincts.
 * @returns {(value: any) => string[]}
 */
export function controle(dossier) {
  const { ids, ancrages } = connus(dossier)
  const inconnu = (id) => !ids.has(id)
  return (value) => {
    const errors = []
    value.paires.forEach((p, i) => {
      for (const k of ['a', 'b']) if (inconnu(p[k])) errors.push(`$.paires[${i}].${k} : id « ${p[k]} » absent du dossier`)
      if (p.a === p.b) errors.push(`$.paires[${i}] : a et b identiques`)
    })
    value.groupe.forEach((id, i) => { if (inconnu(id)) errors.push(`$.groupe[${i}] : id « ${id} » absent du dossier`) })
    value.ancrages.forEach((a, i) => {
      if (!ancrages.has(a)) errors.push(`$.ancrages[${i}] : ancrage « ${a} » absent du dossier (connus : ${[...ancrages].join(', ') || 'aucun'})`)
    })
    return errors
  }
}
