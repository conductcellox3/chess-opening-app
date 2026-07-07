/** PGN の手番号（"1." / "2..." 等）を除去して SAN 配列にする */
export function pgnToSans(pgn) {
  return pgn
    .replace(/\d+\.(\.\.)?/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

/** 初手からカテゴリを判定 */
export function categoryOf(sans) {
  const first = sans[0]
  if (first === 'e4') return '1.e4系'
  if (first === 'd4') return '1.d4系'
  if (first === 'c4') return '1.c4系'
  if (first === 'Nf3') return '1.Nf3系'
  return 'その他'
}

/** 英数字以外を - にして小文字化 */
export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * 辞典エントリを1件生成。
 * @param {string} eco @param {string} name @param {string[]} sans @param {object} jaMap
 */
export function buildEntry(eco, name, sans, jaMap) {
  const family = name.split(':')[0].trim()
  const jaEntry = jaMap[family]
  const sub = name.includes(':') ? name.slice(name.indexOf(':') + 1).trim() : ''
  const entry = {
    id: `dict-${eco.toLowerCase()}-${slugify(name)}`,
    eco,
    name,
    category: categoryOf(sans),
    moves: sans,
  }
  if (jaEntry) {
    entry.nameJa = jaEntry.ja + (sub ? '：' + sub : '')
    if (jaEntry.refUrl) entry.refUrl = jaEntry.refUrl
  }
  return entry
}
