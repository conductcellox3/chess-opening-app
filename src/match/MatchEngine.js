import { loadOpenings } from '../data/OpeningStore.js'
import { enumerateLines } from '../data/openingModel.js'

function isPrefix(prefix, full) {
  if (prefix.length === 0 || prefix.length > full.length) return false
  return prefix.every((san, i) => san === full[i])
}

/**
 * 指した SAN 手順に前方一致する curated 定跡を返す。
 * @param {string[]} sanMoves
 * @returns {{openingId:string, variationId:string|null, name:string, exact:boolean}[]}
 */
export function matchLine(sanMoves) {
  if (!sanMoves || sanMoves.length === 0) return []
  const result = []
  for (const opening of loadOpenings()) {
    for (const entry of enumerateLines(opening)) {
      if (isPrefix(sanMoves, entry.line)) {
        result.push({
          openingId: entry.openingId,
          variationId: entry.variationId,
          name: entry.name,
          exact: sanMoves.length === entry.line.length,
        })
      }
    }
  }
  return result
}
