// LE PROMPT DE LA SYNTHÈSE (AM-20) : court, pour un modèle de 4 B paramètres. Le dossier est réduit aux titres, textes
// (bornés), ancrages et mots partagés avec le pivot ; scores, dates, lots et matrice restent dehors.

import { membres } from './schema.mjs'

export const TEXTE_MAX = 700

const borne = (texte) => {
  const t = String(texte ?? '').replace(/\s+/g, ' ').trim()
  return t.length > TEXTE_MAX ? `${t.slice(0, TEXTE_MAX)}…` : t
}

/** Le dossier réduit à ce que le modèle doit lire. */
export function reduireDossier(dossier) {
  const fiche = (m) => ({
    id: m.id,
    titre: m.titre,
    texte: borne(m.texte),
    ancrages: (m.ancrages ?? []).map((a) => a.ref),
    ...(m.mots ? { motsPartagesAvecLePivot: m.mots } : {}),
  })
  const [pivot, ...voisines] = membres(dossier)
  return { projet: dossier.projet, pivot: fiche(pivot), voisines: voisines.map(fiche) }
}

const SYSTEME = [
  "Tu compares des idées notées dans le journal d'un projet logiciel, pour repérer les doublons.",
  "On te donne une idée pivot et ses voisines (mots communs). Pour chaque voisine, une paire { a: id du pivot, b: id de la voisine, verdict, raison } :",
  '- "même-sujet" : les deux idées décrivent le même problème ou la même demande (même si la formulation diffère) ; les fondre ne perd rien ;',
  '- "liés" : sujets voisins (même module, cause ou suite), mais distincts : les fondre perdrait une demande ;',
  '- "distincts" : sujets différents malgré des mots communs.',
  '"raison" : une phrase courte. "groupe" : les ids des voisines jugées "même-sujet" (liste vide sinon).',
  '"titre" et "texte" : une idée fusionnée du pivot et des seules voisines du groupe, en français, prête à corriger (texte : 2 à 5 phrases, sans rien perdre des faits) ;',
  "n'y mets rien des voisines \"liés\" ou \"distincts\" ; si le groupe est vide, titre et texte reprennent le pivot seul.",
  '"ancrages" : seulement des références recopiées des champs "ancrages" du dossier (liste vide s\'il n\'y en a pas) ; n\'invente aucune référence ni aucun id.',
  '"questions" : ce que l\'auteur doit trancher (liste vide sinon).',
  'Réponds UNIQUEMENT par un objet JSON { paires, groupe, titre, texte, ancrages, questions }.',
].join('\n')

/** Les messages envoyés au modèle pour `dossier`. */
export function messagesSynthese(dossier) {
  return [
    { role: 'system', content: SYSTEME },
    { role: 'user', content: `Dossier :\n${JSON.stringify(reduireDossier(dossier), null, 1)}` },
  ]
}
