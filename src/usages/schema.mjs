// LES FORMATS DE `archimetrics usages-concernes` (AM-22, D-156 (a)) : l'entrée `archiforge.liens-locaux/1` (contrôlée,
// refus nommé), le schéma de la réponse du modèle (passé aussi à Ollama dans `format`) et le contrôle de cohérence avec
// les candidats : une `ref` absente ou en double, ou une raison vide, rejette la réponse. Voir schemas/usages-concernes.md.

export const ENTREE_SCHEMA = 'archiforge.liens-locaux/1'
export const SORTIE_SCHEMA = 'archimetrics.usages-concernes/1'
export const CANDIDATS_MAX = 200
export const RESUME_MAX = 300
export const PROPOSITIONS_MAX = 10

/** Les sortes de candidats admises pour chaque sens. */
export const SORTES = { idee: ['cas'], cas: ['idee', 'lot'] }

const str = { type: 'string' }

/** Le schéma JSON de la réponse attendue du modèle. */
export const REPONSE = {
  type: 'object',
  required: ['propositions'],
  additionalProperties: false,
  properties: {
    propositions: {
      type: 'array',
      items: { type: 'object', required: ['ref', 'raison'], additionalProperties: false, properties: { ref: str, raison: str } },
    },
  },
}

const texte = (v) => typeof v === 'string' && v.trim() !== ''

function erreursSource(source) {
  if (!source || typeof source !== 'object') return ['source : objet attendu']
  const errors = []
  for (const k of ['id', 'titre']) if (!texte(source[k])) errors.push(`source.${k} absent`)
  if (source.texte != null && typeof source.texte !== 'string') errors.push('source.texte : chaîne attendue')
  if (source.modules != null && !(Array.isArray(source.modules) && source.modules.every(texte))) errors.push('source.modules : liste de chemins attendue')
  return errors
}

function erreursCandidat(c, i, sens, vues) {
  const errors = []
  if (!c || typeof c !== 'object' || !texte(c.ref)) return [`candidats[${i}] : ref absente`]
  if (vues.has(c.ref)) errors.push(`candidats[${i}] : ref « ${c.ref} » en double`)
  vues.add(c.ref)
  if (!SORTES[sens].includes(c.sorte)) errors.push(`candidats[${i}] : sorte « ${c.sorte} » hors du sens « ${sens} » (admises : ${SORTES[sens].join(', ')})`)
  if (!texte(c.titre)) errors.push(`candidats[${i}] : titre absent`)
  if (c.resume != null && typeof c.resume !== 'string') errors.push(`candidats[${i}] : resume : chaîne attendue`)
  else if ((c.resume ?? '').length > RESUME_MAX) errors.push(`candidats[${i}] : resume de ${c.resume.length} caractères (au plus ${RESUME_MAX} ; à ArchiForge de résumer)`)
  return errors
}

/** Les erreurs d'une entrée `archiforge.liens-locaux/1` (vide : recevable). */
export function erreursEntree(entree) {
  if (!entree || typeof entree !== 'object' || Array.isArray(entree)) return ['entrée : objet JSON attendu']
  if (entree.schema != null && entree.schema !== ENTREE_SCHEMA) return [`entrée : schema « ${ENTREE_SCHEMA} » attendu`]
  if (!Object.hasOwn(SORTES, entree.sens)) return [`sens « ${entree.sens} » inconnu (idee | cas)`]
  const errors = erreursSource(entree.source)
  const candidats = entree.candidats
  if (!Array.isArray(candidats) || candidats.length === 0) return [...errors, 'candidats : aucun candidat']
  if (candidats.length > CANDIDATS_MAX) return [...errors, `candidats : ${candidats.length} (au plus ${CANDIDATS_MAX} ; à ArchiForge de préfiltrer)`]
  const vues = new Set()
  candidats.forEach((c, i) => errors.push(...erreursCandidat(c, i, entree.sens, vues)))
  return errors
}

/**
 * Le contrôle de cohérence passé à `completeJson` : refs prises dans les candidats, sans double, raisons non vides.
 * @returns {(value: any) => string[]}
 */
export function controle(entree) {
  const refs = new Set(entree.candidats.map((c) => c.ref))
  return (value) => {
    const errors = []
    const vues = new Set()
    value.propositions.forEach((p, i) => {
      if (!refs.has(p.ref)) errors.push(`$.propositions[${i}].ref : « ${p.ref} » absente des candidats`)
      else if (vues.has(p.ref)) errors.push(`$.propositions[${i}].ref : « ${p.ref} » en double`)
      vues.add(p.ref)
      if (!texte(p.raison)) errors.push(`$.propositions[${i}].raison : vide`)
    })
    return errors
  }
}
