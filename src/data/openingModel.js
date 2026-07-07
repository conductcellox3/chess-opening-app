/**
 * 生 curated JSON を共通の正規化形へ。
 * @param {object} raw
 * @returns {object} NormalizedOpening
 */
export function normalizeCurated(raw) {
  return {
    id: raw.id,
    name: raw.name,
    eco: raw.eco ?? '',
    category: raw.category ?? '',
    summary: raw.summary ?? '',
    source: 'curated',
    trunk: raw.trunk ?? raw.moves ?? [],
    comments: raw.comments ?? {},
    variations: (raw.variations ?? []).map((v) => ({
      id: v.id,
      name: v.name,
      fromPly: v.fromPly,
      moves: v.moves ?? [],
      comments: v.comments ?? {},
    })),
  }
}

function findVariation(opening, variationId) {
  const v = opening.variations.find((x) => x.id === variationId)
  if (!v) throw new Error(`unknown variation: ${variationId}`)
  return v
}

/**
 * 幹または選択バリエーションの完全な SAN 手順。
 * @param {object} opening
 * @param {string} [variationId]
 * @returns {string[]}
 */
export function resolveLine(opening, variationId) {
  if (!variationId) return opening.trunk
  const v = findVariation(opening, variationId)
  return opening.trunk.slice(0, v.fromPly).concat(v.moves)
}

/**
 * 幹と各バリエーションを {openingId, variationId, name, line} の配列で返す。
 * @param {object} opening
 * @returns {{openingId:string, variationId:string|null, name:string, line:string[]}[]}
 */
export function enumerateLines(opening) {
  const lines = [
    { openingId: opening.id, variationId: null, name: opening.name, line: opening.trunk },
  ]
  for (const v of opening.variations) {
    lines.push({
      openingId: opening.id,
      variationId: v.id,
      name: v.name,
      line: resolveLine(opening, v.id),
    })
  }
  return lines
}

/**
 * 絶対 ply をキーにした日本語コメント map。
 * @param {object} opening
 * @param {string} [variationId]
 * @returns {Object<number,string>}
 */
export function resolveComments(opening, variationId) {
  const result = {}
  for (const [ply, text] of Object.entries(opening.comments)) {
    result[Number(ply)] = text
  }
  if (variationId) {
    const v = findVariation(opening, variationId)
    for (const [rel, text] of Object.entries(v.comments)) {
      result[v.fromPly + Number(rel)] = text
    }
  }
  return result
}

/**
 * 辞典エントリを共通の正規化形へ（表示名は日本語優先）。
 * @param {object} entry
 * @returns {object} NormalizedOpening（辞典）
 */
export function normalizeDictionary(entry) {
  return {
    id: entry.id,
    name: entry.nameJa ?? entry.name,
    nameEn: entry.name,
    nameJa: entry.nameJa ?? null,
    eco: entry.eco ?? '',
    category: entry.category ?? 'その他',
    summary: '',
    source: 'dictionary',
    trunk: entry.moves ?? [],
    comments: {},
    variations: [],
    refUrl: entry.refUrl ?? null,
  }
}
