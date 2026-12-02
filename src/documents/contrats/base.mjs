// BRIQUES COMMUNES DES CONTRATS DOCUMENTAIRES (AM-13) : un collecteur d'erreurs et les vérifications de champ partagées
// par les quatre contrats. Pur, sans dépendance, sans accès disque : un producteur ou un consommateur peut le copier.

/** Fraîcheur d'un artefact ou d'un passage, telle que la voit le consommateur. */
export const FRESHNESS = Object.freeze(['confirmé', 'à vérifier', 'contradictoire'])

/** Type de mesure d'une quantité de jetons : une estimation n'est jamais présentée comme une mesure réelle. */
export const MEASURES = Object.freeze(['estimé', 'réel'])

const HASH = /^sha256:[0-9a-f]{64}$/
const URI = /^[a-z][a-z0-9+.-]*:\/\/\S+$/i
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

/**
 * Collecteur d'erreurs : chaque vérification ajoute « chemin : message » et rend vrai si le champ est conforme.
 * @param {string[]} errors
 */
export function checker(errors) {
  const fail = (path, msg) => {
    errors.push(`${path} : ${msg}`)
    return false
  }
  return {
    fail,
    object: (v, path) => isObject(v) || fail(path, 'objet attendu'),
    text: (v, path) => (typeof v === 'string' && v.trim() !== '') || fail(path, 'chaîne non vide attendue'),
    textOrNull: (v, path) => v === null || (typeof v === 'string' && v.trim() !== '') || fail(path, 'chaîne non vide ou null attendue'),
    bool: (v, path) => typeof v === 'boolean' || fail(path, 'booléen attendu'),
    count: (v, path) => (Number.isInteger(v) && v >= 0) || fail(path, 'entier positif ou nul attendu'),
    number: (v, path) => (typeof v === 'number' && Number.isFinite(v)) || fail(path, 'nombre fini attendu'),
    oneOf: (v, list, path) => list.includes(v) || fail(path, `valeur attendue parmi ${list.join(' | ')}`),
    hash: (v, path) => (typeof v === 'string' && HASH.test(v)) || fail(path, 'empreinte « sha256:<64 hex> » attendue'),
    date: (v, path) => v === null || (typeof v === 'string' && ISO_DATE.test(v)) || fail(path, 'date ISO 8601 avec fuseau ou null attendue'),
    array: (v, path) => Array.isArray(v) || fail(path, 'tableau attendu'),
    schema: (v, expected, path) => v === expected || fail(path, `« ${expected} » attendu`),
  }
}

/**
 * Vérifie une quantité de jetons `{ value, measure, method }`. `measure` est obligatoire ; `expected`, s'il est donné,
 * impose `estimé` ou `réel` (un budget estimé ne peut pas recevoir une mesure réelle, et inversement).
 * @param {unknown} v
 * @param {string} path
 * @param {string[]} errors
 * @param {'estimé'|'réel'} [expected]
 */
export function checkTokens(v, path, errors, expected) {
  const c = checker(errors)
  if (!c.object(v, path)) return
  c.count(v.value, `${path}.value`)
  if (!('measure' in v)) c.fail(`${path}.measure`, 'type de mesure obligatoire (estimé | réel)')
  else if (c.oneOf(v.measure, MEASURES, `${path}.measure`) && expected && v.measure !== expected) {
    c.fail(`${path}.measure`, `« ${expected} » attendu ici, « ${v.measure} » reçu`)
  }
  c.text(v.method, `${path}.method`)
}

/**
 * Vérifie un emplacement `{ path }` ou `{ uri }` (exactement l'un des deux). Le chemin est relatif à la racine du
 * producteur, en `/`, sans `..` : aucun motif de chemin propre à un producteur n'est imposé.
 */
export function checkLocation(v, path, errors) {
  const c = checker(errors)
  if (!c.object(v, path)) return
  const hasPath = 'path' in v
  const hasUri = 'uri' in v
  if (hasPath === hasUri) return void c.fail(path, 'exactement un champ parmi path | uri attendu')
  if (hasUri) {
    if (typeof v.uri !== 'string' || !URI.test(v.uri)) c.fail(`${path}.uri`, 'URI avec schéma attendue')
    return
  }
  if (!c.text(v.path, `${path}.path`)) return
  const p = v.path
  if (p.startsWith('/') || /^[a-z]:/i.test(p) || p.includes('\\') || p.split('/').includes('..')) {
    c.fail(`${path}.path`, 'chemin relatif en « / », sans « .. », attendu')
  }
}

/** Rend le résultat d'une validation. */
export const result = (errors) => ({ ok: errors.length === 0, errors })
