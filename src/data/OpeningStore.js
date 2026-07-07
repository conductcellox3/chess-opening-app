import { CURATED_OPENINGS } from '../curated/index.js'
import DICTIONARY from './dictionary.json'
import { normalizeCurated, normalizeDictionary } from './openingModel.js'

let _curated = null
let _dict = null
let _dictById = null

function curated() {
  if (!_curated) _curated = CURATED_OPENINGS.map(normalizeCurated)
  return _curated
}
function dict() {
  if (!_dict) _dict = DICTIONARY.map(normalizeDictionary)
  return _dict
}
function dictById() {
  if (!_dictById) _dictById = new Map(dict().map((o) => [o.id, o]))
  return _dictById
}

/** @returns {object[]} 正規化済み curated 一覧 */
export function loadOpenings() {
  return curated()
}

/** @param {string} id @returns {object|undefined} curated→辞典の順で探す */
export function getOpeningById(id) {
  return curated().find((o) => o.id === id) ?? dictById().get(id)
}

/** @returns {object[]} Home 掲載用（curated 全件） */
export function getFeaturedOpenings() {
  return curated()
}

const CATEGORY_ORDER = ['1.e4系', '1.d4系', '1.c4系', '1.Nf3系', 'その他']

/**
 * 辞典を名前部分一致（英/日、大小無視）＋カテゴリで絞る。
 * @param {string} query @param {string} category 'all' で全件
 * @returns {object[]}
 */
export function searchDictionary(query, category) {
  const q = (query ?? '').trim().toLowerCase()
  return dict().filter((o) => {
    if (category && category !== 'all' && o.category !== category) return false
    if (!q) return true
    return (
      o.nameEn.toLowerCase().includes(q) ||
      (o.nameJa && o.nameJa.toLowerCase().includes(q))
    )
  })
}

/** @returns {string[]} 辞典に存在するカテゴリを固定順で */
export function getCategories() {
  const present = new Set(dict().map((o) => o.category))
  return CATEGORY_ORDER.filter((c) => present.has(c))
}
