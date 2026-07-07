import { enumerateLines } from '../data/openingModel.js'
import { buildLine } from '../engine/ChessEngine.js'

/** 1..lineLength の整数を rng で選ぶ */
export function pickPly(lineLength, rng = Math.random) {
  return Math.min(lineLength, Math.floor(rng() * lineLength) + 1)
}

function lineFor(opening, variationId) {
  const entry = enumerateLines(opening).find((e) => e.variationId === (variationId ?? null))
  return entry.line
}

/**
 * 次の一手クイズを1問生成。
 * @param {object} opening @param {string|null} variationId @param {number} ply 1-based
 */
export function generateNextMove(opening, variationId, ply) {
  const line = lineFor(opening, variationId)
  const steps = buildLine(line)            // index0=初期局面
  const before = steps[ply - 1]
  const answer = steps[ply]
  const sideToMove = before.fen.includes(' w ') ? 'white' : 'black'
  return {
    type: 'next-move',
    openingId: opening.id,
    variationId: variationId ?? null,
    prompt: '次の一手を指してください',
    payload: {
      fen: before.fen,
      answerFrom: answer.from,
      answerTo: answer.to,
      answerSan: answer.san,
      sideToMove,
    },
  }
}

/** rng でシャッフルした新配列を返す（Fisher–Yates） */
function shuffle(arr, rng = Math.random) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 全 openings の全ラインを平坦化した名前プール */
export function namePool(openings) {
  return openings.flatMap((o) => enumerateLines(o))
}

/**
 * 名前当てクイズを1問生成（最大4択、名前は重複させない）。
 * @param {object} target pool の1要素 @param {object[]} pool @param {()=>number} rng
 */
export function generateName(target, pool, rng = Math.random) {
  const distractors = shuffle(
    pool.filter((p) => p.name !== target.name),
    rng
  )
  const uniqueNames = []
  for (const d of distractors) {
    if (!uniqueNames.includes(d.name)) uniqueNames.push(d.name)
    if (uniqueNames.length >= 3) break
  }
  const choices = shuffle([target.name, ...uniqueNames], rng)
  return {
    type: 'name',
    openingId: target.openingId,
    variationId: target.variationId,
    prompt: 'この手順のオープニング名は？',
    payload: {
      moves: target.line,
      choices,
      answerIndex: choices.indexOf(target.name),
    },
  }
}
