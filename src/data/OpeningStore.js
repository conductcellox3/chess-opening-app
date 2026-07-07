import { CURATED_OPENINGS } from '../curated/index.js'
import { normalizeCurated } from './openingModel.js'

let _cache = null

function all() {
  if (!_cache) _cache = CURATED_OPENINGS.map(normalizeCurated)
  return _cache
}

/** @returns {object[]} 正規化済みオープニング一覧 */
export function loadOpenings() {
  return all()
}

/** @param {string} id @returns {object|undefined} */
export function getOpeningById(id) {
  return all().find((o) => o.id === id)
}

/** @returns {object[]} Home 掲載用（Plan 1 では全件） */
export function getFeaturedOpenings() {
  return all()
}
