// TERMES ET RÉFÉRENCES (AM-15) : tokenisation déterministe d'une requête ou d'un passage, et extraction des références
// explicites (D-xxx, identifiant de lot, #n).
//
// Repris, adapté en ESM sans dépendance :
// - découpe camelCase / PascalCase et séparateurs : `tokenizeCamel`, lolve-cartography
//   (C:/lolve-cartography/lib/context/method-search.cjs:42-49) ;
// - mots vides FR/EN : `STOPWORDS` du même fichier (l. 15-21), complétés par `STOP_WORDS` de Claudicator
//   (C:/claudicator/scripts/cartography-search.cjs:3-8) et par les articles et prépositions courts du français ;
// - comparaison sans casse ni accents : `normaliser` du cockpit (C:/jgr/archiforge/src/cockpit/index-archi.js).

const STOPWORDS = new Set([
  // lolve-cartography (method-search.cjs)
  'les', 'des', 'une', 'est', 'que', 'qui', 'dans', 'pour', 'par', 'sur', 'avec', 'son', 'ses', 'leur', 'mes', 'nos',
  'vos', 'aux', 'pas', 'plus', 'tout', 'mais', 'comme', 'bien', 'aussi', 'quand', 'donc', 'cette', 'ces',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'not', 'are', 'have', 'when', 'can', 'should',
  // Claudicator (cartography-search.cjs), sans accents
  'sans', 'sous', 'vers', 'chez', 'entre', 'depuis', 'avant', 'apres', 'selon', 'parmi', 'cela', 'ceci', 'leurs',
  'dont', 'ainsi', 'puis', 'avoir', 'etre', 'faire',
  // articles, pronoms et prépositions courts
  'le', 'la', 'de', 'du', 'un', 'et', 'en', 'au', 'ou', 'ne', 'se', 'ce', 'il', 'elle', 'on', 'nous', 'vous', 'ils',
  'of', 'to', 'in', 'is', 'it', 'on', 'or', 'an', 'as', 'at', 'be', 'by',
])

/** Minuscules sans accents (NFD, diacritiques retirés). */
export const fold = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * Les termes d'un texte : découpe sur les séparateurs puis sur les frontières camelCase, minuscules sans accents,
 * mots vides et termes d'un caractère retirés. L'ordre et les répétitions sont gardés (fréquence).
 * @param {string} text
 * @returns {string[]}
 */
export function tokenize(text) {
  if (!text) return []
  return String(text)
    .split(/[^\p{L}\p{N}]+/u)
    .flatMap((w) => w.split(/(?<=\p{Ll})(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/u))
    .map(fold)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w))
}

const REFERENCE = /(?<![\p{L}\p{N}-])(?:[A-Z]{1,4}-\d+|#\d+)(?![\p{L}\p{N}])/gu

/**
 * Les références explicites d'une requête, sans doublon, dans l'ordre : décisions (`D-046`), lots (`AM-15`), issues
 * (`#8`). La requête restante (références ôtées) sert aux termes.
 * @param {string} query
 * @returns {{ references: string[], rest: string }}
 */
export function splitReferences(query) {
  const references = [...new Set(String(query).match(REFERENCE) ?? [])]
  return { references, rest: String(query).replace(REFERENCE, ' ') }
}

/** Expression qui retrouve une référence dans un texte, comme mot entier, sans casse. */
export function referencePattern(ref) {
  const body = ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<![\\p{L}\\p{N}-])${body}(?![\\p{L}\\p{N}])`, 'iu')
}
