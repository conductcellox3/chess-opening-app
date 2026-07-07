const KEY = 'chess-app:favorites'

/** @returns {string[]} 保存済みお気に入りID（破損/未設定時は空） */
export function getFavorites() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

/** @param {string} id */
export function isFavorite(id) {
  return getFavorites().includes(id)
}

/**
 * お気に入りを切り替えて保存し、更新後の配列を返す。
 * @param {string} id @returns {string[]}
 */
export function toggleFavorite(id) {
  const cur = getFavorites()
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* 保存失敗時も更新後の配列は返す */
  }
  return next
}

const DIFF_KEY = 'chess-app:difficulty'

/** @returns {string} 保存済み難易度（未設定/破損時は 'medium'） */
export function getDifficulty() {
  try {
    return localStorage.getItem(DIFF_KEY) || 'medium'
  } catch {
    return 'medium'
  }
}

/** @param {string} key */
export function setDifficulty(key) {
  try {
    localStorage.setItem(DIFF_KEY, key)
  } catch {
    /* 保存失敗は無視 */
  }
}
