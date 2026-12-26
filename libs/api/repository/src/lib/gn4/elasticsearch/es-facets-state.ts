/**
 * Facets state is an object like this:
 *
 * {
 *   'tag': {
 *     'world': true,
 *     'vector': true
 *   },
 *   'availableInService' : {
 *     'availableInViewService': '+linkProtocol:\/OGC:WMS.*\/'
 *   },
 *   'resourceType': {
 *     'service': {
 *       'serviceType': {
 *         'OGC:WMS': true
 *         'OGC:WFS': false
 *       }
 *     },
 *     'download': {
 *       'serviceType': {
 *       }
 *     },
 *     'dataset': true
 *   }
 * }
 */
export function facetsStateToQueryString(facetsState: any): string {
  const query = []
  for (const indexKey in facetsState) {
    if (indexKey in facetsState) {
      const queryChunk = parseStateNode(
        indexKey,
        facetsState[indexKey],
        undefined
      )
      if (queryChunk) {
        query.push(queryChunk)
      }
    }
  }
  return query.join(' AND ').trim()
}

function parseStateNode(
  nodeName: string,
  node: any,
  indexKey: string | undefined
): string {
  let queryString = ''
  if (node && typeof node === 'object') {
    const chunks = []
    for (const p in node) {
      // nesting
      if (node[p] && typeof node[p] === 'object') {
        const nextLvlKey = Object.keys(node[p])[0]
        const nextLvlState = node[p][nextLvlKey]
        if (Object.keys(nextLvlState).length) {
          const nestedChunks = [nodeName + ':' + '"' + p + '"']
          const chunk = parseStateNode(
            nextLvlKey,
            nextLvlState,
            nextLvlKey
          ).trim()
          if (chunk) {
            nestedChunks.push(chunk)
          }
          chunks.push('(' + nestedChunks.join(' AND ') + ')')
        }
      } else {
        const chunk = parseStateNode(p, node[p], nodeName).trim()
        if (chunk) {
          chunks.push(chunk)
        }
      }
    }
    if (chunks && chunks.length) {
      queryString += '('
      queryString += chunks.join(' ')
      queryString += ')'
    }
  } else if (typeof node === 'string') {
    queryString += node
  } else if (node === true) {
    queryString += indexKey + ':"' + nodeName + '"'
  } else if (node === false) {
    queryString += '-' + indexKey + ':"' + nodeName + '"'
  }
  return queryString
}
