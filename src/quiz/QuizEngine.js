import { enumerateLines } from '../data/openingModel.js'
import { buildLine } from '../engine/ChessEngine.js'

/** 1..lineLength の整数を rng で選ぶ */
export function pickPly(lineLength, rng = Math.random) {
  return Math.min(lineLength, Math.floor(rng() * lineLength) + 1)
}

function entryFor(opening, variationId) {
  return enumerateLines(opening).find((e) => e.variationId === (variationId ?? null))
}

/**
 * 次の一手クイズを1問生成。
 * @param {object} opening @param {string|null} variationId @param {number} ply 1-based
 */
export function generateNextMove(opening, variationId, ply) {
  const entry = entryFor(opening, variationId)
  const steps = buildLine(entry.line)      // index0=初期局面
  const before = steps[ply - 1]
  const answer = steps[ply]
  const sideToMove = before.fen.includes(' w ') ? 'white' : 'black'
  return {
    type: 'next-move',
    openingId: opening.id,
    variationId: variationId ?? null,
    name: entry.name,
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

/**
 * 並べ替えクイズを1問生成（元と異なる順にシャッフル）。
 */
export function generateReorder(target, rng = Math.random) {
  const ordered = target.line
  let shuffled = shuffle(ordered, rng)
  if (ordered.length > 1 && shuffled.every((s, i) => s === ordered[i])) {
    // rng が同一順を返した場合の確実なフォールバック（1つ回転で必ず異なる順にする）
    shuffled = ordered.slice(1).concat(ordered[0])
  }
  return {
    type: 'reorder',
    openingId: target.openingId,
    variationId: target.variationId,
    name: target.name,
    prompt: '手を正しい順にタップしてください',
    payload: { orderedSans: ordered, shuffledSans: shuffled },
  }
}

/**
 * 種類ごとにクイズセッションを生成（作れる分だけ、最大 count）。
 * @param {{type:string, openings:object[], count?:number, rng?:()=>number}} opts
 */
export function buildQuizSession({ type, openings, count = 8, rng = Math.random }) {
  const pool = namePool(openings)
  let questions = []
  if (type === 'next-move') {
    questions = pool.map((entry) => {
      const opening = openings.find((o) => o.id === entry.openingId)
      return generateNextMove(opening, entry.variationId, pickPly(entry.line.length, rng))
    })
  } else if (type === 'name') {
    questions = pool.map((entry) => generateName(entry, pool, rng))
  } else if (type === 'reorder') {
    questions = pool.filter((e) => e.line.length >= 2).map((entry) => generateReorder(entry, rng))
  }
  return shuffle(questions, rng).slice(0, count)
}
