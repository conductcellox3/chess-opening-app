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
