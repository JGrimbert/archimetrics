// CORPUS FACTICE pour les tests des passages et de la recherche (AM-15) : artefacts construits en mémoire, sans disque.

import { makeArtifact } from '../../src/documents/inventaire/commun.mjs'
import { passagesOf } from '../../src/documents/passages/index.mjs'

/** Un artefact `git.markdown` conforme pour le texte donné. */
export function artifactFor(path, text, extra = {}) {
  return makeArtifact({
    producer: 'git', project: 'factice', type: 'git.markdown', title: extra.title ?? path, location: { path },
    origin: { repository: 'o/r', commit: 'abc' }, text, bytes: Buffer.byteLength(text),
  })
}

/** Les entrées de recherche `{ artifact, passage, freshness }` d'un corpus `{ chemin: texte }`. */
export function entriesOf(docs, { freshness = 'confirmé', maxLines } = {}) {
  return Object.entries(docs).flatMap(([path, text]) => {
    const artifact = artifactFor(path, text)
    return passagesOf(artifact, text, { maxLines }).map((passage) => ({ artifact, passage, freshness }))
  })
}
