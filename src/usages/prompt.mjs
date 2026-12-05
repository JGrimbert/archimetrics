// LE PROMPT DE `usages-concernes` (AM-22) : court, pour un modèle de 4 B paramètres. La source (titre, texte borné,
// modules s'il y en a), puis une ligne par candidat « ref · titre · resume ». Consigne : même besoin ou même code ;
// un mot commun ne suffit pas.

import { PROPOSITIONS_MAX } from './schema.mjs'

export const TEXTE_MAX = 1200

const plat = (t) => String(t ?? '').replace(/\s+/g, ' ').trim()
const borne = (t) => (plat(t).length > TEXTE_MAX ? `${plat(t).slice(0, TEXTE_MAX)}…` : plat(t))

const NOMS = { idee: 'une idée notée', cas: "un cas d'usage" }
const CIBLES = { idee: "les cas d'usage", cas: 'les idées et les lots' }

function systeme(sens) {
  return [
    `Tu relies les éléments du journal d'un projet logiciel. On te donne ${NOMS[sens]} (la source) et des candidats : ${CIBLES[sens]}, un par ligne « ref · titre · résumé ».`,
    'Rends les candidats concernés par la source : ceux qui portent sur le même besoin de l\'utilisateur ou sur le même code.',
    'Un mot commun ne suffit pas : un candidat qui partage seulement des mots (« idée », « lot », « archi », « cockpit »…) sans traiter le même besoin n\'est pas concerné.',
    `Au plus ${PROPOSITIONS_MAX} propositions, de la plus concernée à la moins concernée ; aucune si rien ne concerne la source (liste vide).`,
    'Chaque proposition : { "ref": la ref recopiée telle quelle du candidat, "raison": une phrase courte en français qui dit le besoin ou le code commun }.',
    "N'invente aucune ref. Réponds UNIQUEMENT par un objet JSON { \"propositions\": [...] }.",
  ].join('\n')
}

/** Le message de l'utilisateur : la source puis les candidats, une ligne chacun. */
export function texteEntree(entree) {
  const { source, candidats } = entree
  const lignes = ['Source :', `titre : ${plat(source.titre)}`]
  if (plat(source.texte)) lignes.push(`texte : ${borne(source.texte)}`)
  if (source.modules?.length) lignes.push(`modules : ${source.modules.join(', ')}`)
  lignes.push('', `Candidats (${candidats.length}) :`)
  for (const c of candidats) lignes.push(`${c.ref} · ${plat(c.titre)} · ${plat(c.resume) || '—'}`)
  return lignes.join('\n')
}

// Ollama tronque sans le dire un prompt plus long que sa fenêtre (4 096 jetons par défaut, mesuré le 2026-12-05) :
// la fenêtre est réglée d'après la taille du prompt (≈ 3 caractères par jeton en français, + 1 024 pour la réponse et
// les réessais), par paliers de 4 096 pour limiter les rechargements du modèle.
export const CONTEXTE_MIN = 4096
export const CONTEXTE_MAX = 32768

/** La fenêtre de contexte (`num_ctx`) nécessaire pour `entree`. */
export function contexteNecessaire(entree) {
  const caracteres = messagesUsages(entree).reduce((s, m) => s + m.content.length, 0)
  const jetons = Math.ceil(caracteres / 3) + 1024
  return Math.min(CONTEXTE_MAX, Math.max(CONTEXTE_MIN, Math.ceil(jetons / CONTEXTE_MIN) * CONTEXTE_MIN))
}

/** Les messages envoyés au modèle pour `entree`. */
export function messagesUsages(entree) {
  return [
    { role: 'system', content: systeme(entree.sens) },
    { role: 'user', content: texteEntree(entree) },
  ]
}
