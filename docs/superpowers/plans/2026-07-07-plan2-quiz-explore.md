# Plan 2: クイズ・探索モード Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 学習盤に一手クイズ・探索モードを足し、下部タブバーと横断クイズタブ（次の一手・名前当て・並べ替え、白番黒番両対応）を追加して、学んだ定跡を確認・定着できるようにする。

**Architecture:** Plan 1 の方針を踏襲。ロジック（`MatchEngine`・`QuizEngine`・`ChessEngine.moveToSan`）は純関数として UI から分離し Vitest で TDD。乱数はテスト用に注入可能（`rng` 引数、既定 `Math.random`）。`BoardView` にドラッグ入力（`interactive` / `onMove`）を後方互換で追加。`StudyBoard` はモード切替シェルに整理し、ガイドを `GuideMode` に抽出、`NextMoveQuiz`/`ExploreMode` を足す。クイズタブは `AppShell` の下部タブから開く。

**Tech Stack:** React 18 / Vite 5 / react-router-dom 6 / chess.js 1 / react-chessboard 4 / Vitest 2 / @testing-library/react。JavaScript（JSX、TypeScript 不使用）。npm。

## Global Constraints

- 言語は JavaScript（`.js` / `.jsx`）。TypeScript は使わない。
- 依存は Plan 1 のまま（新規追加なし）。`npm install` 済み。ネットワーク不要。
- テストは `npx vitest run <file>` を**フォアグラウンド**で実行。全体は `npx vitest run`。
- chess.js は ESM `import { Chess } from 'chess.js'`。SAN 文字列を `game.move()`。**不正手は例外**。
- SAN 手順の配列だけを保持し、FEN は実行時に算出（データに保存しない）。
- UI 文言・オープニング名・解説はすべて日本語。スマホ縦向き。
- **UI 方針（[[ui-mobile-onehand-preferences]]）**: 主要な操作ボタンは大きいタップ領域（`.study-controls` 相当、min-height ~56px）、選択チップはコンパクト（`.variation-chips` 相当）、読ませたいテキスト（コメント/問題文/一致定跡名）は盤の**上**に置き、下の操作ボタンを親指で押しても隠れないようにする。左寄せ維持。
- 乱数を使う純関数は `rng`（`() => number`、既定 `Math.random`）を引数で受け、テストは決定的な rng を渡す。
- Git 識別子はインラインで: `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -m "..."`。`--no-verify` 禁止。

### 既存インターフェース（Plan 1、変更しないもの）

- `src/engine/ChessEngine.js`: `START_FEN`、`buildLine(sanMoves) -> {fen,san,from,to}[]`（index0=初期局面）、`isLegalSan(fen,san) -> boolean`。
- `src/data/openingModel.js`: `normalizeCurated(raw)`、`resolveLine(opening, variationId) -> string[]`、`resolveComments(opening, variationId) -> {ply:number->string}`。
- `src/data/OpeningStore.js`: `loadOpenings() -> NormalizedOpening[]`、`getOpeningById(id)`、`getFeaturedOpenings()`。
- `NormalizedOpening`: `{id, name, eco, category, summary, source, trunk:[], comments:{}, variations:[{id,name,fromPly,moves:[],comments:{}}]}`。
- `src/components/BoardView.jsx`: 既定 export、props `fen`、`orientation`、`lastMove`。ルート div に `data-testid="board"` `data-fen`。
- `src/screens/StudyBoard.jsx`（ガイドモード、変数 `effPly`/`effVariationId` の派生ステートパターンあり）、`src/screens/Home.jsx`、`src/App.jsx`（BrowserRouter + 2ルート）。

### スコープ外（Plan 3）

- 辞典 / Lichess データセット / お気に入り / 成績永続化 / PWA・オフライン。
- クイズ範囲は curated のみ（お気に入り範囲なし）。成績はセッション内表示のみ（保存なし）。
- 成り先選択 UI（`moveToSan` はクイーン固定）。

---

## File Structure

- `src/engine/ChessEngine.js`（変更: `moveToSan` 追加）＋ `src/engine/ChessEngine.test.js`（追記）
- `src/data/openingModel.js`（変更: `enumerateLines` 追加）＋ `src/data/openingModel.test.js`（追記）
- `src/match/MatchEngine.js`（新）＋ `src/match/MatchEngine.test.js`
- `src/quiz/QuizEngine.js`（新）＋ `src/quiz/QuizEngine.test.js`
- `src/components/BoardView.jsx`（変更）＋ `src/components/BoardView.test.jsx`（追記）
- `src/components/TabBar.jsx`（新）＋ `src/components/TabBar.test.jsx`
- `src/screens/AppShell.jsx`（新）
- `src/App.jsx`（変更: AppShell レイアウト＋クイズルート）
- `src/screens/study/GuideMode.jsx`（新: StudyBoard から抽出）＋ `src/screens/study/GuideMode.test.jsx`
- `src/screens/study/ExploreMode.jsx`（新）＋ `src/screens/study/ExploreMode.test.jsx`
- `src/screens/StudyBoard.jsx`（変更: モード切替シェル）＋ `src/screens/StudyBoard.test.jsx`（更新）
- `src/quiz/NextMoveQuiz.jsx`（新）＋ `src/quiz/NextMoveQuiz.test.jsx`
- `src/quiz/NameQuiz.jsx`（新）＋ `src/quiz/NameQuiz.test.jsx`
- `src/quiz/ReorderQuiz.jsx`（新）＋ `src/quiz/ReorderQuiz.test.jsx`
- `src/screens/QuizScreen.jsx`（新）＋ `src/screens/QuizScreen.test.jsx`
- `src/styles.css`（変更: タブバー・クイズ用の最小スタイル追記）

---

## Task 1: ChessEngine.moveToSan（ドラッグ→SAN 変換）

**Files:**
- Modify: `src/engine/ChessEngine.js`
- Test: `src/engine/ChessEngine.test.js`（追記）

**Interfaces:**
- Produces: `moveToSan(fen: string, from: string, to: string): string | null` — 指定局面で `from→to`（成りはクイーン固定 `promotion:'q'`）の手の SAN を返す。非合法なら `null`（例外を投げない）。

- [ ] **Step 1: 失敗するテストを追記**

```js
import { moveToSan } from './ChessEngine.js'

describe('moveToSan', () => {
  it('returns SAN for a legal move from the start', () => {
    expect(moveToSan(START_FEN, 'e2', 'e4')).toBe('e4')
    expect(moveToSan(START_FEN, 'g1', 'f3')).toBe('Nf3')
  })
  it('returns null for an illegal move', () => {
    expect(moveToSan(START_FEN, 'e2', 'e5')).toBeNull()
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/engine/ChessEngine.test.js`
Expected: FAIL（`moveToSan` 未定義）

- [ ] **Step 3: 実装を追記**

```js
/**
 * 指定局面で from→to の手を SAN で返す（成りはクイーン固定）。非合法なら null。
 * @param {string} fen @param {string} from @param {string} to
 * @returns {string|null}
 */
export function moveToSan(fen, from, to) {
  const game = new Chess(fen)
  try {
    const move = game.move({ from, to, promotion: 'q' })
    return move.san
  } catch {
    return null
  }
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/engine/ChessEngine.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/engine/ChessEngine.js src/engine/ChessEngine.test.js
git commit -m "feat: add ChessEngine.moveToSan for drag-to-SAN conversion"
```

---

## Task 2: openingModel.enumerateLines ＋ MatchEngine.matchLine（照合ロジック）

**Files:**
- Modify: `src/data/openingModel.js`、Test: `src/data/openingModel.test.js`（追記）
- Create: `src/match/MatchEngine.js`、`src/match/MatchEngine.test.js`

**Interfaces:**
- Consumes: `resolveLine`（openingModel）、`loadOpenings`（OpeningStore）。
- Produces:
  - `enumerateLines(opening): {openingId, variationId, name, line: string[]}[]` — 幹（`variationId:null`, `name:opening.name`）＋各バリエーション（`name:variation.name`, `line:resolveLine(opening, v.id)`）。
  - `matchLine(sanMoves: string[]): {openingId, variationId, name, exact: boolean}[]` — 全 curated の enumerateLines を走査し、`sanMoves`（非空）が `line` の**前方一致**（`line.slice(0,len)` が一致し `len<=line.length`）となるものを返す。`exact` は `len===line.length`。`sanMoves` 空なら `[]`。

- [ ] **Step 1: enumerateLines の失敗テストを追記（openingModel.test.js）**

```js
import { enumerateLines } from './openingModel.js'

describe('enumerateLines', () => {
  it('lists the trunk and each variation with names and full lines', () => {
    const raw = {
      id: 'x', name: '幹の名', moves: ['e4', 'e5'],
      variations: [{ id: 'v1', name: 'V1', fromPly: 2, moves: ['Nf3'] }],
    }
    const lines = enumerateLines(normalizeCurated(raw))
    expect(lines[0]).toEqual({ openingId: 'x', variationId: null, name: '幹の名', line: ['e4', 'e5'] })
    expect(lines[1]).toEqual({ openingId: 'x', variationId: 'v1', name: 'V1', line: ['e4', 'e5', 'Nf3'] })
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/data/openingModel.test.js`
Expected: FAIL（`enumerateLines` 未定義）

- [ ] **Step 3: enumerateLines を実装（openingModel.js に追記）**

```js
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
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/data/openingModel.test.js`
Expected: PASS

- [ ] **Step 5: MatchEngine の失敗テストを書く（MatchEngine.test.js）**

```js
import { describe, it, expect } from 'vitest'
import { matchLine } from './MatchEngine.js'

describe('matchLine', () => {
  it('returns empty for no moves', () => {
    expect(matchLine([])).toEqual([])
  })
  it('matches openings whose line has the played moves as a prefix', () => {
    const res = matchLine(['e4', 'e5'])
    const names = res.map((r) => r.name)
    expect(names).toContain('イタリアン・ゲーム')       // 幹の前方一致
    expect(names).toContain('ジウオコ・ピアノ')         // 変化も e4 e5 で前方一致
    expect(res.every((r) => r.exact === false)).toBe(true) // まだ途中
  })
  it('flags exact when the full line is reached', () => {
    const res = matchLine(['e4', 'c5'])
    const sicilian = res.find((r) => r.name === 'シシリアン・ディフェンス')
    expect(sicilian.exact).toBe(true)  // シシリアン幹は e4 c5 で完結
  })
  it('returns empty when off book', () => {
    expect(matchLine(['a4', 'a5', 'h4'])).toEqual([])
  })
})
```

- [ ] **Step 6: 失敗を確認**

Run: `npx vitest run src/match/MatchEngine.test.js`
Expected: FAIL（`matchLine` 未定義）

- [ ] **Step 7: MatchEngine を実装（MatchEngine.js）**

```js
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
```

- [ ] **Step 8: 通過を確認**

Run: `npx vitest run src/match/MatchEngine.test.js`
Expected: PASS

- [ ] **Step 9: コミット**

```bash
git add src/data/openingModel.js src/data/openingModel.test.js src/match/
git commit -m "feat: add enumerateLines and MatchEngine.matchLine"
```

---

## Task 3: QuizEngine — 次の一手の出題生成

**Files:**
- Create: `src/quiz/QuizEngine.js`、`src/quiz/QuizEngine.test.js`

**Interfaces:**
- Consumes: `enumerateLines`（openingModel）、`buildLine`（ChessEngine）。
- Produces:
  - `generateNextMove(opening, variationId, ply): Question` — 対象ラインの `ply` 手目（1-based、`ply>=1` かつ `<= line.length`）を正解手とする問題。返り値:
    `{ type:'next-move', openingId, variationId, prompt, payload:{ fen, answerFrom, answerTo, answerSan, sideToMove } }`。
    `fen` は `ply-1` 手適用後の局面、`answerSan` は `ply` 手目の SAN、`answerFrom/To` はその手の from/to、`sideToMove` は `fen` の手番（`'white'|'black'`）。
  - `pickPly(lineLength, rng): number` — 1..lineLength の整数を rng で選ぶ（ヘルパ、export する）。

- [ ] **Step 1: 失敗テストを書く**

```js
import { describe, it, expect } from 'vitest'
import { generateNextMove, pickPly } from './QuizEngine.js'
import { normalizeCurated } from '../data/openingModel.js'

const italian = normalizeCurated({
  id: 'italian-game', name: 'イタリアン・ゲーム', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
})

describe('pickPly', () => {
  it('maps rng 0 to 1 and near-1 to lineLength', () => {
    expect(pickPly(5, () => 0)).toBe(1)
    expect(pickPly(5, () => 0.999)).toBe(5)
  })
})

describe('generateNextMove', () => {
  it('builds a next-move question for a given ply', () => {
    const q = generateNextMove(italian, null, 3) // 3手目 = Nf3
    expect(q.type).toBe('next-move')
    expect(q.answerSanEquals ?? q.payload.answerSan).toBe('Nf3')
    expect(q.payload.answerFrom).toBe('g1')
    expect(q.payload.answerTo).toBe('f3')
    expect(q.payload.sideToMove).toBe('white')
    expect(q.payload.fen).toContain(' w ') // 3手目は白番
  })
  it('reports black to move on an even ply', () => {
    const q = generateNextMove(italian, null, 2) // 2手目 = e5（黒）
    expect(q.payload.sideToMove).toBe('black')
    expect(q.payload.answerSan).toBe('e5')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/quiz/QuizEngine.test.js`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装**

```js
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
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/quiz/QuizEngine.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/quiz/QuizEngine.js src/quiz/QuizEngine.test.js
git commit -m "feat: add QuizEngine next-move question generation"
```

---

## Task 4: QuizEngine — オープニング名当ての出題生成（4択）

**Files:**
- Modify: `src/quiz/QuizEngine.js`、`src/quiz/QuizEngine.test.js`（追記）

**Interfaces:**
- Produces:
  - `namePool(openings): {openingId, variationId, name, line}[]` — 全 openings の enumerateLines を平坦化した名前プール（export）。
  - `generateName(target, pool, rng): Question` — `target`（プールの1要素）を正解に、`pool` から名前が異なる誤答3件を選び4択を作る。返り値:
    `{ type:'name', openingId, variationId, prompt, payload:{ moves, choices:[name×4], answerIndex } }`。`choices` は rng でシャッフル、`answerIndex` は正解位置。プールに名前が4種未満なら**あるだけ**で作る（最低2択）。

- [ ] **Step 1: 失敗テストを追記**

```js
import { namePool, generateName } from './QuizEngine.js'

const sicilian = normalizeCurated({
  id: 'sicilian-defense', name: 'シシリアン・ディフェンス', moves: ['e4', 'c5'],
  variations: [{ id: 'najdorf', name: 'ナジドルフ', fromPly: 2, moves: ['Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6'] }],
})

describe('generateName', () => {
  it('makes a 4-choice question with the target name as the answer', () => {
    const pool = namePool([italian, sicilian])   // italian は 1名(幹のみ), sicilian は 2名(幹+ナジドルフ) = 3名
    const target = pool.find((p) => p.name === 'ナジドルフ')
    const q = generateName(target, pool, () => 0)
    expect(q.type).toBe('name')
    expect(q.payload.choices).toContain('ナジドルフ')
    expect(q.payload.choices[q.payload.answerIndex]).toBe('ナジドルフ')
    // プールの名前が3種なので choices は3件（4未満はあるだけ）
    expect(q.payload.choices.length).toBe(3)
    expect(new Set(q.payload.choices).size).toBe(q.payload.choices.length) // 重複なし
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/quiz/QuizEngine.test.js`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装を追記**

```js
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
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/quiz/QuizEngine.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/quiz/QuizEngine.js src/quiz/QuizEngine.test.js
git commit -m "feat: add QuizEngine name question generation"
```

---

## Task 5: QuizEngine — 並べ替え出題 ＋ セッション生成

**Files:**
- Modify: `src/quiz/QuizEngine.js`、`src/quiz/QuizEngine.test.js`（追記）

**Interfaces:**
- Produces:
  - `generateReorder(target, rng): Question` — `{ type:'reorder', openingId, variationId, prompt, payload:{ orderedSans, shuffledSans } }`。`orderedSans` は `target.line`、`shuffledSans` は rng でシャッフル（順序が元と異なることを保証：同一なら再シャッフル、単手なら例外的にそのまま）。
  - `buildQuizSession({ type, openings, count, rng }): Question[]` — 指定 `type` の問題を作れるだけ作り、rng でシャッフルして最大 `count`（既定8）件返す。next-move は各ライン1問（ランダム ply）、name は各プール要素1問、reorder は2手以上のライン各1問。

- [ ] **Step 1: 失敗テストを追記**

```js
import { generateReorder, buildQuizSession } from './QuizEngine.js'

describe('generateReorder', () => {
  it('shuffles into a different order than the original', () => {
    const target = { openingId: 'italian-game', variationId: null, name: 'x', line: ['e4','e5','Nf3','Nc6','Bc4'] }
    const q = generateReorder(target, () => 0.42)
    expect(q.payload.orderedSans).toEqual(['e4','e5','Nf3','Nc6','Bc4'])
    expect(q.payload.shuffledSans).toHaveLength(5)
    expect(q.payload.shuffledSans.slice().sort()).toEqual(q.payload.orderedSans.slice().sort())
  })
})

describe('buildQuizSession', () => {
  it('caps the number of questions to count', () => {
    const qs = buildQuizSession({ type: 'next-move', openings: [italian, sicilian], count: 3, rng: () => 0.5 })
    expect(qs.length).toBeLessThanOrEqual(3)
    expect(qs.every((q) => q.type === 'next-move')).toBe(true)
  })
  it('returns only as many as can be built when short', () => {
    const qs = buildQuizSession({ type: 'name', openings: [italian], count: 8, rng: () => 0.5 })
    expect(qs.length).toBeGreaterThan(0)
    expect(qs.every((q) => q.type === 'name')).toBe(true)
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/quiz/QuizEngine.test.js`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装を追記**

```js
/**
 * 並べ替えクイズを1問生成（元と異なる順にシャッフル）。
 */
export function generateReorder(target, rng = Math.random) {
  const ordered = target.line
  let shuffled = shuffle(ordered, rng)
  if (ordered.length > 1) {
    let guard = 0
    while (shuffled.every((s, i) => s === ordered[i]) && guard < 10) {
      shuffled = shuffle(ordered, rng)
      guard++
    }
  }
  return {
    type: 'reorder',
    openingId: target.openingId,
    variationId: target.variationId,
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
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/quiz/QuizEngine.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/quiz/QuizEngine.js src/quiz/QuizEngine.test.js
git commit -m "feat: add QuizEngine reorder generation and session builder"
```

---

## Task 6: BoardView にドラッグ入力を追加（後方互換）

**Files:**
- Modify: `src/components/BoardView.jsx`、`src/components/BoardView.test.jsx`（追記）

**Interfaces:**
- Produces（追加 props、既存は不変）:
  - `interactive?: boolean`（既定 false）— true で駒ドラッグ可。
  - `onMove?: (from: string, to: string) => void` — ドラッグで駒を置いたとき呼ぶ。
  - ルート div に `data-interactive`（"true"/"false"）を付与（テスト用）。`onPieceDrop` は `onMove(from,to)` を呼び **false を返す**（表示は `fen` prop 制御のまま／正誤判定は呼び出し側責務）。

- [ ] **Step 1: 失敗テストを追記**

```jsx
import { fireEvent } from '@testing-library/react'

describe('BoardView interactive', () => {
  it('defaults to non-interactive', () => {
    render(<BoardView fen={START_FEN} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-interactive', 'false')
  })
  it('marks interactive when enabled', () => {
    render(<BoardView fen={START_FEN} interactive onMove={() => {}} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-interactive', 'true')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/components/BoardView.test.jsx`
Expected: FAIL（`data-interactive` 無し）

- [ ] **Step 3: BoardView を更新**

```jsx
import { Chessboard } from 'react-chessboard'

const HIGHLIGHT = { background: 'rgba(255, 213, 79, 0.5)' }

/**
 * 盤表示ラッパー。interactive のときだけドラッグを受け付け onMove を呼ぶ。
 * @param {{fen:string, orientation?:'white'|'black', lastMove?:{from:string,to:string}|null,
 *          interactive?:boolean, onMove?:(from:string,to:string)=>void}} props
 */
export default function BoardView({
  fen, orientation = 'white', lastMove = null, interactive = false, onMove,
}) {
  const squareStyles = lastMove
    ? { [lastMove.from]: HIGHLIGHT, [lastMove.to]: HIGHLIGHT }
    : {}
  function handleDrop(from, to) {
    if (interactive && onMove) onMove(from, to)
    return false // 表示は fen prop 制御。正誤/更新は呼び出し側が担当
  }
  return (
    <div data-testid="board" data-fen={fen} data-interactive={String(interactive)}>
      <Chessboard
        position={fen}
        boardOrientation={orientation}
        arePiecesDraggable={interactive}
        onPieceDrop={handleDrop}
        customSquareStyles={squareStyles}
      />
    </div>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/components/BoardView.test.jsx`
Expected: PASS（既存の data-fen テストも継続 PASS）

- [ ] **Step 5: コミット**

```bash
git add src/components/BoardView.jsx src/components/BoardView.test.jsx
git commit -m "feat: add interactive drag input to BoardView"
```

---

## Task 7: TabBar ＋ AppShell ＋ ルーティング

**Files:**
- Create: `src/components/TabBar.jsx`、`src/components/TabBar.test.jsx`、`src/screens/AppShell.jsx`
- Modify: `src/App.jsx`、`src/styles.css`（追記）

**Interfaces:**
- Consumes: react-router-dom（`NavLink`, `Outlet`, `useLocation`）。
- Produces:
  - `TabBar` — 下部固定タブ。🏠 Home（`/`）と 🧩 クイズ（`/quiz`）。各タブ `data-testid="tab-home"` / `tab-quiz"`。現在地に応じ `aria-current="page"`（Home タブは `/` と `/study` 配下で有効、クイズタブは `/quiz` 配下で有効）。
  - `AppShell` — `<div class="app-shell"><main class="app-main"><Outlet/></main><TabBar/></div>`。

- [ ] **Step 1: TabBar の失敗テストを書く**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TabBar from './TabBar.jsx'

function renderAt(path) {
  return render(<MemoryRouter initialEntries={[path]}><TabBar /></MemoryRouter>)
}

describe('TabBar', () => {
  it('links to home and quiz', () => {
    renderAt('/')
    expect(screen.getByTestId('tab-home')).toHaveAttribute('href', '/')
    expect(screen.getByTestId('tab-quiz')).toHaveAttribute('href', '/quiz')
  })
  it('marks home active on a /study route', () => {
    renderAt('/study/italian-game')
    expect(screen.getByTestId('tab-home')).toHaveAttribute('aria-current', 'page')
  })
  it('marks quiz active on a /quiz route', () => {
    renderAt('/quiz')
    expect(screen.getByTestId('tab-quiz')).toHaveAttribute('aria-current', 'page')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/components/TabBar.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: TabBar を実装**

```jsx
import { useLocation, Link } from 'react-router-dom'

export default function TabBar() {
  const { pathname } = useLocation()
  const homeActive = pathname === '/' || pathname.startsWith('/study')
  const quizActive = pathname.startsWith('/quiz')
  return (
    <nav className="tab-bar">
      <Link data-testid="tab-home" to="/" aria-current={homeActive ? 'page' : undefined}>
        🏠<span>Home</span>
      </Link>
      <Link data-testid="tab-quiz" to="/quiz" aria-current={quizActive ? 'page' : undefined}>
        🧩<span>クイズ</span>
      </Link>
    </nav>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/components/TabBar.test.jsx`
Expected: PASS

- [ ] **Step 5: AppShell を作成**

```jsx
import { Outlet } from 'react-router-dom'
import TabBar from '../components/TabBar.jsx'

export default function AppShell() {
  return (
    <div className="app-shell">
      <main className="app-main"><Outlet /></main>
      <TabBar />
    </div>
  )
}
```

- [ ] **Step 6: App.jsx をレイアウト付きルートに更新**

```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppShell from './screens/AppShell.jsx'
import Home from './screens/Home.jsx'
import StudyBoard from './screens/StudyBoard.jsx'
import QuizScreen from './screens/QuizScreen.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/study/:openingId" element={<StudyBoard />} />
          <Route path="/quiz" element={<QuizScreen />} />
          <Route path="/quiz/play" element={<QuizScreen />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
```

**注意:** この時点で `QuizScreen` は Task 13 まで未作成。App.jsx がビルドで壊れないよう、**Task 13 まで一時的に** `src/screens/QuizScreen.jsx` にプレースホルダを置く:

```jsx
export default function QuizScreen() {
  return <p style={{ padding: 12 }}>クイズ（準備中）</p>
}
```

- [ ] **Step 7: styles.css にタブバー等の最小スタイルを追記**

```css
/* 下部タブバー */
.app-shell { min-height: 100vh; }
.app-main { padding-bottom: 64px; }  /* タブバー分の余白 */
.tab-bar {
  position: fixed; bottom: 0; left: 50%; transform: translateX(-50%);
  width: 100%; max-width: 480px; display: flex; border-top: 1px solid #ddd;
  background: #fff;
}
.tab-bar a {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 56px; text-decoration: none; color: #666; font-size: 12px; gap: 2px;
}
.tab-bar a[aria-current="page"] { color: #1769c4; font-weight: bold; }
```

- [ ] **Step 8: 全体テストとビルドを確認**

Run: `npx vitest run` then `npm run build`
Expected: 全テスト PASS、`dist/` 生成成功（Home/Study が AppShell 配下で描画、既存テストも継続）。

- [ ] **Step 9: コミット**

```bash
git add src/components/TabBar.jsx src/components/TabBar.test.jsx src/screens/AppShell.jsx src/screens/QuizScreen.jsx src/App.jsx src/styles.css
git commit -m "feat: add bottom tab bar, AppShell layout, and quiz routes"
```

---

## Task 8: StudyBoard をモード切替シェルへ整理（GuideMode 抽出）

**Files:**
- Create: `src/screens/study/GuideMode.jsx`、`src/screens/study/GuideMode.test.jsx`
- Modify: `src/screens/StudyBoard.jsx`、`src/screens/StudyBoard.test.jsx`（更新）

**Interfaces:**
- Produces:
  - `GuideMode({ opening })` — Plan 1 の学習盤ガイド UI（バリエーションチップ、手数、コメント、盤、prev/next/autoplay/flip）。ply/variation の state を内部で保持。testid は従来通り（`var-trunk`/`var-<id>`/`prev`/`next`/`autoplay`/`flip`/`comment`/`board`）。
  - `StudyBoard`（シェル）— `getOpeningById(openingId)` で解決、無ければ「オープニングが見つかりません」。モードタブ（`data-testid="mode-guide"`/`mode-quiz"`/`mode-explore"`、`aria-pressed`）。既定 `guide`。アクティブモード要素を `key={openingId}` 付きで描画（オープリング切替で確実にリセット）。この Task では guide のみ配線（quiz/explore は Task 9/10）。

**背景:** Plan 1 の StudyBoard はガイド専用。モードが増えるためシェルとガイドを分離する。`key={openingId}` による再マウントで、Plan 1 の「派生ステートで遷移対応」ロジックは不要になり GuideMode 側は素直な state で書ける。

- [ ] **Step 1: GuideMode の失敗テストを書く（GuideMode.test.jsx）**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { START_FEN } from '../../engine/ChessEngine.js'
import { normalizeCurated } from '../../data/openingModel.js'
import GuideMode from './GuideMode.jsx'

const italian = normalizeCurated({
  id: 'italian-game', name: 'イタリアン・ゲーム', moves: ['e4','e5','Nf3','Nc6','Bc4'],
  comments: { 5: 'ビショップを c4 へ。相手の弱点 f7 を睨む狙い。' },
  variations: [{ id: 'giuoco-piano', name: 'ジウオコ・ピアノ', fromPly: 5, moves: ['Bc5','c3','Nf6'], comments: { 1: '静かなゲーム' } }],
})

describe('GuideMode', () => {
  it('starts at the initial position and advances', () => {
    render(<GuideMode opening={italian} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
    fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('board')).not.toHaveAttribute('data-fen', START_FEN)
  })
  it('shows a variation comment at its ply after switching', () => {
    render(<GuideMode opening={italian} />)
    fireEvent.click(screen.getByTestId('var-giuoco-piano'))
    for (let i = 0; i < 6; i++) fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('comment').textContent).toContain('静かなゲーム')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/screens/study/GuideMode.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: GuideMode を実装（現 StudyBoard のガイド UI を移植。`opening` は props、openingId 依存の派生ステートは不要）**

```jsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { resolveLine, resolveComments } from '../../data/openingModel.js'
import { buildLine } from '../../engine/ChessEngine.js'
import BoardView from '../../components/BoardView.jsx'

export default function GuideMode({ opening }) {
  const [variationId, setVariationId] = useState(undefined)
  const [ply, setPly] = useState(0)
  const [orientation, setOrientation] = useState('white')
  const [playing, setPlaying] = useState(false)

  const steps = useMemo(() => buildLine(resolveLine(opening, variationId)), [opening, variationId])
  const comments = useMemo(() => resolveComments(opening, variationId), [opening, variationId])
  const atEnd = ply >= steps.length - 1
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!playing) return
    if (atEnd) { setPlaying(false); return }
    intervalRef.current = setInterval(() => setPly((p) => Math.min(p + 1, steps.length - 1)), 900)
    return () => clearInterval(intervalRef.current)
  }, [playing, atEnd, steps.length])

  const current = steps[ply] ?? steps[0]
  const lastMove = current.from ? { from: current.from, to: current.to } : null
  const commentText = comments[ply] ?? (ply === 0 ? opening.summary : '')

  function selectVariation(id) { setVariationId(id); setPly(0); setPlaying(false) }

  return (
    <div>
      <div className="variation-chips">
        <button data-testid="var-trunk" onClick={() => selectVariation(undefined)} aria-pressed={!variationId}>幹</button>
        {opening.variations.map((v) => (
          <button key={v.id} data-testid={`var-${v.id}`} onClick={() => selectVariation(v.id)} aria-pressed={variationId === v.id}>{v.name}</button>
        ))}
      </div>

      <p style={{ fontSize: 13, color: '#666', margin: '8px 0 2px' }}>{ply} / {steps.length - 1} 手目</p>
      <p data-testid="comment" style={{ minHeight: '3.5em', margin: '0 0 8px', lineHeight: 1.5 }}>{commentText}</p>

      <BoardView fen={current.fen} orientation={orientation} lastMove={lastMove} />

      <div className="study-controls">
        <button data-testid="prev" onClick={() => setPly((p) => Math.max(p - 1, 0))}>◀</button>
        <button data-testid="autoplay" onClick={() => setPlaying((v) => !v)}>{playing ? '⏸' : '▶自動'}</button>
        <button data-testid="next" onClick={() => setPly((p) => Math.min(p + 1, steps.length - 1))}>▶</button>
        <button data-testid="flip" onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>盤反転</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/screens/study/GuideMode.test.jsx`
Expected: PASS

- [ ] **Step 5: StudyBoard をシェルに書き換え**

```jsx
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { getOpeningById } from '../data/OpeningStore.js'
import GuideMode from './study/GuideMode.jsx'

const MODES = [
  { id: 'guide', label: '📖 ガイド' },
  { id: 'quiz', label: '✍️ 一手クイズ' },
  { id: 'explore', label: '🔍 探索' },
]

export default function StudyBoard() {
  const { openingId } = useParams()
  const opening = getOpeningById(openingId)
  const [mode, setMode] = useState('guide')

  if (!opening) {
    return <p style={{ padding: 16 }}>オープニングが見つかりません</p>
  }

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ margin: '4px 0' }}>{opening.name}</h2>
      <div className="mode-tabs">
        {MODES.map((m) => (
          <button key={m.id} data-testid={`mode-${m.id}`}
            onClick={() => setMode(m.id)} aria-pressed={mode === m.id}>{m.label}</button>
        ))}
      </div>
      {mode === 'guide' && <GuideMode key={openingId} opening={opening} />}
      {mode === 'quiz' && <p data-testid="mode-quiz-body">（一手クイズは準備中）</p>}
      {mode === 'explore' && <p data-testid="mode-explore-body">（探索は準備中）</p>}
    </div>
  )
}
```

- [ ] **Step 6: StudyBoard.test.jsx を更新（モードシェル前提に）**

既存ファイルの内容を次で置き換える:

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { START_FEN } from '../engine/ChessEngine.js'
import StudyBoard from './StudyBoard.jsx'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/study/:openingId" element={<StudyBoard />} /></Routes>
    </MemoryRouter>
  )
}

describe('StudyBoard shell', () => {
  it('shows the opening name and guide mode by default', () => {
    renderAt('/study/italian-game')
    expect(screen.getByRole('heading', { name: 'イタリアン・ゲーム' })).toBeInTheDocument()
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
    expect(screen.getByTestId('mode-guide')).toHaveAttribute('aria-pressed', 'true')
  })
  it('switches to quiz and explore mode tabs', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('mode-explore'))
    expect(screen.getByTestId('mode-explore')).toHaveAttribute('aria-pressed', 'true')
  })
  it('shows not-found for unknown opening', () => {
    renderAt('/study/nope')
    expect(screen.getByText('オープニングが見つかりません')).toBeInTheDocument()
  })
})
```

- [ ] **Step 7: styles.css にモードタブの最小スタイルを追記**

```css
/* 学習盤のモードタブ */
.mode-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.mode-tabs button { padding: 8px 12px; font-size: 14px; }
```

- [ ] **Step 8: 全体テストを確認**

Run: `npx vitest run`
Expected: 全 PASS（GuideMode・StudyBoard 新テスト含む。Plan 1 の StudyBoard 旧テストは本 Task で置き換え済み）。

- [ ] **Step 9: コミット**

```bash
git add src/screens/study/GuideMode.jsx src/screens/study/GuideMode.test.jsx src/screens/StudyBoard.jsx src/screens/StudyBoard.test.jsx src/styles.css
git commit -m "refactor: split StudyBoard into mode shell + GuideMode"
```

---

## Task 9: NextMoveQuiz コンポーネント ＋ 学習盤の一手クイズ配線

**Files:**
- Create: `src/quiz/NextMoveQuiz.jsx`、`src/quiz/NextMoveQuiz.test.jsx`
- Modify: `src/screens/StudyBoard.jsx`（quiz モードに配線）

**Interfaces:**
- Consumes: `moveToSan`（ChessEngine）、`BoardView`、`buildQuizSession` or `generateNextMove`（QuizEngine）。
- Produces:
  - `NextMoveQuiz({ questions, onFinish })` — `questions`（next-move Question 配列）を1問ずつ出題。盤を `interactive` 表示し `sideToMove` 側を手前に向ける。`onMove(from,to)` を `moveToSan(fen,from,to)` で SAN 化し `answerSan` と照合。正解 → `data-testid="feedback"` に「正解！」、少し後に次の問題（テストのため「次へ」ボタン `data-testid="next-q"` を出す）。不正解 → 「不正解」＋正解手ハイライト＋`next-q`。最終問題後は `onFinish(correctCount, total)` を呼ぶ。判定用に隠し要素は不要、`feedback` テキストで表現。
  - `StudyBoard` quiz モード: `buildQuizSession({type:'next-move', openings:[opening], count:5})` を作って `<NextMoveQuiz questions={...} onFinish={()=>setMode('guide')} />`。

- [ ] **Step 1: 失敗テストを書く（NextMoveQuiz.test.jsx）**

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

import NextMoveQuiz from './NextMoveQuiz.jsx'

const q = {
  type: 'next-move', openingId: 'italian-game', variationId: null,
  prompt: '次の一手を指してください',
  payload: {
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    answerFrom: 'g1', answerTo: 'f3', answerSan: 'Nf3', sideToMove: 'white',
  },
}

// BoardView をモックして onMove を直接叩けるボタンに差し替え
vi.mock('../components/BoardView.jsx', () => ({
  default: ({ onMove }) => (
    <div>
      <button data-testid="play-correct" onClick={() => onMove('g1', 'f3')}>correct</button>
      <button data-testid="play-wrong" onClick={() => onMove('e1', 'e2')}>wrong</button>
    </div>
  ),
}))

describe('NextMoveQuiz', () => {
  it('accepts the correct move', () => {
    render(<NextMoveQuiz questions={[q]} onFinish={() => {}} />)
    fireEvent.click(screen.getByTestId('play-correct'))
    expect(screen.getByTestId('feedback').textContent).toContain('正解')
  })
  it('rejects a wrong move and calls onFinish with the score', () => {
    const onFinish = vi.fn()
    render(<NextMoveQuiz questions={[q]} onFinish={onFinish} />)
    fireEvent.click(screen.getByTestId('play-wrong'))
    expect(screen.getByTestId('feedback').textContent).toContain('不正解')
    fireEvent.click(screen.getByTestId('next-q'))
    expect(onFinish).toHaveBeenCalledWith(0, 1)
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/quiz/NextMoveQuiz.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: NextMoveQuiz を実装**

```jsx
import { useState } from 'react'
import { moveToSan } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function NextMoveQuiz({ questions, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState(null) // null | 'correct' | 'wrong'

  const q = questions[idx]
  const { fen, answerFrom, answerTo, answerSan, sideToMove } = q.payload
  const highlight = result === 'wrong' ? { from: answerFrom, to: answerTo } : null

  function handleMove(from, to) {
    if (result) return
    const san = moveToSan(fen, from, to)
    if (san === null) return // 非合法は無反応
    if (san === answerSan) { setResult('correct'); setCorrect((c) => c + 1) }
    else setResult('wrong')
  }

  function next() {
    const total = questions.length
    if (idx + 1 >= total) {
      onFinish(correct, total)
    } else {
      setIdx((i) => i + 1)
      setResult(null)
    }
  }

  return (
    <div>
      <p style={{ margin: '8px 0' }}>{q.prompt}（{idx + 1}/{questions.length}）</p>
      <p data-testid="feedback" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {result === 'correct' ? '正解！' : result === 'wrong' ? `不正解（正解: ${answerSan}）` : ''}
      </p>
      <BoardView fen={fen} orientation={sideToMove} lastMove={highlight} interactive onMove={handleMove} />
      {result && (
        <div className="study-controls">
          <button data-testid="next-q" onClick={next}>次へ ▶</button>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/quiz/NextMoveQuiz.test.jsx`
Expected: PASS

- [ ] **Step 5: StudyBoard の quiz モードを配線**

`src/screens/StudyBoard.jsx` の import に追加:

```jsx
import NextMoveQuiz from '../quiz/NextMoveQuiz.jsx'
import { buildQuizSession } from '../quiz/QuizEngine.js'
```

quiz プレースホルダ行を置き換え:

```jsx
      {mode === 'quiz' && (
        <NextMoveQuiz
          key={openingId}
          questions={buildQuizSession({ type: 'next-move', openings: [opening], count: 5 })}
          onFinish={() => setMode('guide')}
        />
      )}
```

- [ ] **Step 6: 全体テストを確認**

Run: `npx vitest run`
Expected: 全 PASS。

- [ ] **Step 7: コミット**

```bash
git add src/quiz/NextMoveQuiz.jsx src/quiz/NextMoveQuiz.test.jsx src/screens/StudyBoard.jsx
git commit -m "feat: add NextMoveQuiz and wire study one-move quiz mode"
```

---

## Task 10: ExploreMode コンポーネント ＋ 探索モード配線

**Files:**
- Create: `src/screens/study/ExploreMode.jsx`、`src/screens/study/ExploreMode.test.jsx`
- Modify: `src/screens/StudyBoard.jsx`（explore モードに配線）

**Interfaces:**
- Consumes: `Chess`（chess.js 経由の `moveToSan`＋手適用）、`BoardView`、`matchLine`（MatchEngine）、`START_FEN`/`buildLine`（ChessEngine）。
- Produces:
  - `ExploreMode({ opening })` — 初期局面から `interactive` 盤で自由に駒を動かす。指した合法手を SAN 列に積み、`matchLine(sans)` の結果（名前）を盤の**上**に常時表示（`data-testid="match-names"`）。一致ゼロなら「定跡から外れました（該当なし）」。`data-testid="explore-back"`（1手戻す）と `explore-reset"`（最初から）。`opening` は将来の用途向けに受けるが照合は全 curated 対象。

- [ ] **Step 1: 失敗テストを書く（ExploreMode.test.jsx）**

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { normalizeCurated } from '../../data/openingModel.js'
import ExploreMode from './ExploreMode.jsx'

vi.mock('../../components/BoardView.jsx', () => ({
  default: ({ onMove }) => (
    <div>
      <button data-testid="m-e4" onClick={() => onMove('e2', 'e4')}>e4</button>
      <button data-testid="m-e5" onClick={() => onMove('e7', 'e5')}>e5</button>
      <button data-testid="m-a3" onClick={() => onMove('a2', 'a3')}>a3</button>
    </div>
  ),
}))

const italian = normalizeCurated({ id: 'italian-game', name: 'イタリアン・ゲーム', moves: ['e4','e5','Nf3','Nc6','Bc4'] })

describe('ExploreMode', () => {
  it('shows matching opening names as moves are played', () => {
    render(<ExploreMode opening={italian} />)
    fireEvent.click(screen.getByTestId('m-e4'))
    fireEvent.click(screen.getByTestId('m-e5'))
    expect(screen.getByTestId('match-names').textContent).toContain('イタリアン・ゲーム')
  })
  it('reports off-book when no line matches', () => {
    render(<ExploreMode opening={italian} />)
    fireEvent.click(screen.getByTestId('m-e4'))
    fireEvent.click(screen.getByTestId('m-e5'))
    fireEvent.click(screen.getByTestId('m-a3'))
    expect(screen.getByTestId('match-names').textContent).toContain('定跡から外れました')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/screens/study/ExploreMode.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: ExploreMode を実装**

```jsx
import { useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { START_FEN, buildLine } from '../../engine/ChessEngine.js'
import { matchLine } from '../../match/MatchEngine.js'
import BoardView from '../../components/BoardView.jsx'

export default function ExploreMode() {
  const [sans, setSans] = useState([])

  const steps = useMemo(() => buildLine(sans), [sans])
  const current = steps[steps.length - 1]
  const matches = useMemo(() => matchLine(sans), [sans])
  const names = [...new Set(matches.map((m) => m.name))]

  function handleMove(from, to) {
    const game = new Chess(current.fen)
    let move
    try { move = game.move({ from, to, promotion: 'q' }) } catch { return } // 非合法は無視
    setSans((prev) => [...prev, move.san])
  }

  const orientation = current.fen.includes(' w ') ? 'white' : 'black'
  const lastMove = current.from ? { from: current.from, to: current.to } : null

  return (
    <div>
      <p data-testid="match-names" style={{ minHeight: '2.5em', margin: '8px 0', lineHeight: 1.5 }}>
        {sans.length === 0
          ? '駒を動かすと一致する定跡名が出ます'
          : names.length > 0
            ? '一致: ' + names.join(' / ')
            : '定跡から外れました（該当なし）'}
      </p>
      <BoardView fen={current.fen} orientation={orientation} lastMove={lastMove} interactive onMove={handleMove} />
      <div className="study-controls">
        <button data-testid="explore-back" onClick={() => setSans((p) => p.slice(0, -1))}>◀ 1手戻す</button>
        <button data-testid="explore-reset" onClick={() => setSans([])}>最初から</button>
      </div>
    </div>
  )
}
```

（注: `START_FEN` は import 済みだが直接は未使用でも可。lint 無しのため問題なし。未使用を避けたい場合は import から外す。）

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/screens/study/ExploreMode.test.jsx`
Expected: PASS

- [ ] **Step 5: StudyBoard の explore モードを配線**

`src/screens/StudyBoard.jsx` の import に追加:

```jsx
import ExploreMode from './study/ExploreMode.jsx'
```

explore プレースホルダ行を置き換え:

```jsx
      {mode === 'explore' && <ExploreMode key={openingId} opening={opening} />}
```

- [ ] **Step 6: 全体テストを確認**

Run: `npx vitest run`
Expected: 全 PASS。

- [ ] **Step 7: コミット**

```bash
git add src/screens/study/ExploreMode.jsx src/screens/study/ExploreMode.test.jsx src/screens/StudyBoard.jsx
git commit -m "feat: add ExploreMode with live opening matching"
```

---

## Task 11: NameQuiz コンポーネント

**Files:**
- Create: `src/quiz/NameQuiz.jsx`、`src/quiz/NameQuiz.test.jsx`

**Interfaces:**
- Consumes: `buildLine`（ChessEngine）、`BoardView`。
- Produces:
  - `NameQuiz({ questions, onFinish })` — name Question を1問ずつ。`payload.moves` を `buildLine` で最終局面まで進めて盤表示（非 interactive）。4択ボタン（`data-testid="choice-<i>"`）。選択で正誤 `data-testid="feedback"`、正解選択肢をハイライト（`aria-pressed`）。`data-testid="next-q"` で次へ／最終後 `onFinish(correct, total)`。

- [ ] **Step 1: 失敗テストを書く（NameQuiz.test.jsx）**

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import NameQuiz from './NameQuiz.jsx'

vi.mock('../components/BoardView.jsx', () => ({ default: () => <div data-testid="board" /> }))

const q = {
  type: 'name', openingId: 'italian-game', variationId: null,
  prompt: 'この手順のオープニング名は？',
  payload: { moves: ['e4','e5','Nf3','Nc6','Bc4'], choices: ['シシリアン・ディフェンス', 'イタリアン・ゲーム'], answerIndex: 1 },
}

describe('NameQuiz', () => {
  it('marks a correct choice and finishes with score', () => {
    const onFinish = vi.fn()
    render(<NameQuiz questions={[q]} onFinish={onFinish} />)
    fireEvent.click(screen.getByTestId('choice-1'))
    expect(screen.getByTestId('feedback').textContent).toContain('正解')
    fireEvent.click(screen.getByTestId('next-q'))
    expect(onFinish).toHaveBeenCalledWith(1, 1)
  })
  it('marks a wrong choice', () => {
    render(<NameQuiz questions={[q]} onFinish={() => {}} />)
    fireEvent.click(screen.getByTestId('choice-0'))
    expect(screen.getByTestId('feedback').textContent).toContain('不正解')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/quiz/NameQuiz.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: NameQuiz を実装**

```jsx
import { useState } from 'react'
import { buildLine } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function NameQuiz({ questions, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [picked, setPicked] = useState(null)

  const q = questions[idx]
  const { moves, choices, answerIndex } = q.payload
  const steps = buildLine(moves)
  const fen = steps[steps.length - 1].fen
  const answered = picked !== null

  function pick(i) {
    if (answered) return
    setPicked(i)
    if (i === answerIndex) setCorrect((c) => c + 1)
  }
  function next() {
    const total = questions.length
    if (idx + 1 >= total) onFinish(correct, total)
    else { setIdx((n) => n + 1); setPicked(null) }
  }

  return (
    <div>
      <p style={{ margin: '8px 0' }}>{q.prompt}（{idx + 1}/{questions.length}）</p>
      <p data-testid="feedback" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {!answered ? '' : picked === answerIndex ? '正解！' : `不正解（正解: ${choices[answerIndex]}）`}
      </p>
      <BoardView fen={fen} />
      <div className="variation-chips" style={{ marginTop: 8 }}>
        {choices.map((c, i) => (
          <button key={i} data-testid={`choice-${i}`} onClick={() => pick(i)}
            aria-pressed={answered && i === answerIndex}>{c}</button>
        ))}
      </div>
      {answered && (
        <div className="study-controls"><button data-testid="next-q" onClick={next}>次へ ▶</button></div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/quiz/NameQuiz.test.jsx`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/quiz/NameQuiz.jsx src/quiz/NameQuiz.test.jsx
git commit -m "feat: add NameQuiz component"
```

---

## Task 12: ReorderQuiz コンポーネント

**Files:**
- Create: `src/quiz/ReorderQuiz.jsx`、`src/quiz/ReorderQuiz.test.jsx`

**Interfaces:**
- Consumes: `buildLine`（ChessEngine）、`BoardView`。
- Produces:
  - `ReorderQuiz({ questions, onFinish })` — reorder Question を1問ずつ。シャッフル手をチップ（`data-testid="chip-<san>"`）で提示。正しい順に1手ずつタップ → 盤が進む・チップは消える。誤タップは弾く（`data-testid="feedback"` に軽い注意）。全手正順で「クリア」→ `data-testid="next-q"`。最終後 `onFinish(correct, total)`（各問オールクリアで correct+1）。

**注意:** 同一 SAN が複数回出るライン（例: 無し想定だが）に備え、チップはインデックス付きで管理する。testid はタップ対象を一意にするため `chip-<i>` を使う。

- [ ] **Step 1: 失敗テストを書く（ReorderQuiz.test.jsx）**

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ReorderQuiz from './ReorderQuiz.jsx'

vi.mock('../components/BoardView.jsx', () => ({ default: ({ fen }) => <div data-testid="board" data-fen={fen} /> }))

const q = {
  type: 'reorder', openingId: 'sicilian-defense', variationId: null,
  prompt: '手を正しい順にタップしてください',
  payload: { orderedSans: ['e4', 'c5'], shuffledSans: ['c5', 'e4'] },
}

describe('ReorderQuiz', () => {
  it('accepts moves tapped in the correct order and finishes', () => {
    const onFinish = vi.fn()
    render(<ReorderQuiz questions={[q]} onFinish={onFinish} />)
    fireEvent.click(screen.getByTestId('chip-e4'))  // 正しい最初の手
    fireEvent.click(screen.getByTestId('chip-c5'))  // 次
    expect(screen.getByTestId('feedback').textContent).toContain('クリア')
    fireEvent.click(screen.getByTestId('next-q'))
    expect(onFinish).toHaveBeenCalledWith(1, 1)
  })
  it('rejects a wrong tap', () => {
    render(<ReorderQuiz questions={[q]} onFinish={() => {}} />)
    fireEvent.click(screen.getByTestId('chip-c5')) // 順番違い
    expect(screen.getByTestId('feedback').textContent).toContain('違います')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/quiz/ReorderQuiz.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: ReorderQuiz を実装**

```jsx
import { useMemo, useState } from 'react'
import { buildLine } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function ReorderQuiz({ questions, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [placed, setPlaced] = useState(0)      // 正しく置けた手数
  const [used, setUsed] = useState([])         // 使用済みチップの index
  const [note, setNote] = useState('')

  const q = questions[idx]
  const { orderedSans, shuffledSans } = q.payload
  const cleared = placed >= orderedSans.length

  const fen = useMemo(() => {
    const steps = buildLine(orderedSans.slice(0, placed))
    return steps[steps.length - 1].fen
  }, [orderedSans, placed])

  function tap(i) {
    if (cleared || used.includes(i)) return
    if (shuffledSans[i] === orderedSans[placed]) {
      setUsed((u) => [...u, i])
      setPlaced((p) => p + 1)
      setNote((placed + 1 >= orderedSans.length) ? 'クリア！' : '')
    } else {
      setNote('違います。次の手を選んでください')
    }
  }
  function next() {
    const total = questions.length
    const gained = cleared ? 1 : 0
    if (idx + 1 >= total) onFinish(correct + gained, total)
    else {
      setCorrect((c) => c + gained)
      setIdx((n) => n + 1); setPlaced(0); setUsed([]); setNote('')
    }
  }

  return (
    <div>
      <p style={{ margin: '8px 0' }}>{q.prompt}（{idx + 1}/{questions.length}）</p>
      <p data-testid="feedback" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>{note}</p>
      <div className="variation-chips">
        {shuffledSans.map((san, i) => (
          <button key={i} data-testid={`chip-${san}`} disabled={used.includes(i)}
            onClick={() => tap(i)}>{san}</button>
        ))}
      </div>
      <BoardView fen={fen} />
      {cleared && (
        <div className="study-controls"><button data-testid="next-q" onClick={next}>次へ ▶</button></div>
      )}
    </div>
  )
}
```

（注: テストの `chip-<san>` は SAN 一意を前提。curated の各ラインは同一手の重複が無いため成立。将来重複が出たら `chip-<i>` に変更する。）

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/quiz/ReorderQuiz.test.jsx`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/quiz/ReorderQuiz.jsx src/quiz/ReorderQuiz.test.jsx
git commit -m "feat: add ReorderQuiz component"
```

---

## Task 13: QuizScreen（設定 → 出題 → 結果）

**Files:**
- Modify: `src/screens/QuizScreen.jsx`（Task 7 のプレースホルダを置換）、Create: `src/screens/QuizScreen.test.jsx`
- Modify: `src/styles.css`（追記）

**Interfaces:**
- Consumes: `loadOpenings`（OpeningStore）、`buildQuizSession`（QuizEngine）、`NextMoveQuiz`/`NameQuiz`/`ReorderQuiz`、`Link`（復習導線）。
- Produces:
  - `QuizScreen` — 単一コンポーネントで3フェーズを内部 state で管理（`phase: 'setup'|'play'|'result'`）。
    - setup: 種類選択（`data-testid="type-next-move"`/`type-name"`/`type-reorder"`）と範囲選択（全 or カテゴリ、`data-testid="range-<value>"`）、開始ボタン `data-testid="start"`。
    - play: 選択 type に応じ該当クイズコンポーネントを描画。`onFinish(correct,total)` で result へ。作れた問題数が0なら「この範囲では問題を作れません」を表示し setup に戻す導線。
    - result: 「◯/◯ 正解（◯%）」を `data-testid="score"` に表示、`data-testid="retry"`（setup へ）と Home 導線。

- [ ] **Step 1: 失敗テストを書く（QuizScreen.test.jsx）**

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuizScreen from './QuizScreen.jsx'

// 出題UIはモックして即 onFinish を呼べるボタンにする
vi.mock('../quiz/NextMoveQuiz.jsx', () => ({
  default: ({ questions, onFinish }) => (
    <button data-testid="finish" onClick={() => onFinish(questions.length, questions.length)}>finish</button>
  ),
}))

function renderScreen() {
  return render(<MemoryRouter><QuizScreen /></MemoryRouter>)
}

describe('QuizScreen', () => {
  it('runs a next-move session and shows a perfect score', () => {
    renderScreen()
    fireEvent.click(screen.getByTestId('type-next-move'))
    fireEvent.click(screen.getByTestId('start'))
    fireEvent.click(screen.getByTestId('finish'))
    expect(screen.getByTestId('score').textContent).toMatch(/100\s*%/)
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/screens/QuizScreen.test.jsx`
Expected: FAIL（プレースホルダのまま）

- [ ] **Step 3: QuizScreen を実装（プレースホルダを置換）**

```jsx
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadOpenings } from '../data/OpeningStore.js'
import { buildQuizSession } from '../quiz/QuizEngine.js'
import NextMoveQuiz from '../quiz/NextMoveQuiz.jsx'
import NameQuiz from '../quiz/NameQuiz.jsx'
import ReorderQuiz from '../quiz/ReorderQuiz.jsx'

const TYPES = [
  { id: 'next-move', label: '次の一手' },
  { id: 'name', label: 'オープニング名当て' },
  { id: 'reorder', label: '手順の並べ替え' },
]

export default function QuizScreen() {
  const openings = useMemo(() => loadOpenings(), [])
  const categories = useMemo(
    () => [...new Set(openings.map((o) => o.category).filter(Boolean))],
    [openings]
  )

  const [phase, setPhase] = useState('setup')
  const [type, setType] = useState('next-move')
  const [range, setRange] = useState('all')
  const [questions, setQuestions] = useState([])
  const [score, setScore] = useState({ correct: 0, total: 0 })

  function start() {
    const inRange = range === 'all' ? openings : openings.filter((o) => o.category === range)
    const qs = buildQuizSession({ type, openings: inRange, count: 8 })
    setQuestions(qs)
    setPhase('play')
  }
  function finish(correct, total) { setScore({ correct, total }); setPhase('result') }

  if (phase === 'result') {
    const pct = score.total ? Math.round((score.correct / score.total) * 100) : 0
    return (
      <div style={{ padding: 12 }}>
        <h2>結果</h2>
        <p data-testid="score" style={{ fontSize: 20 }}>{score.correct} / {score.total} 正解（{pct}%）</p>
        <div className="study-controls">
          <button data-testid="retry" onClick={() => setPhase('setup')}>もう一度</button>
          <Link to="/" style={{ alignSelf: 'center' }}>Home へ</Link>
        </div>
      </div>
    )
  }

  if (phase === 'play') {
    if (questions.length === 0) {
      return (
        <div style={{ padding: 12 }}>
          <p>この範囲では問題を作れません。</p>
          <button data-testid="retry" onClick={() => setPhase('setup')}>戻る</button>
        </div>
      )
    }
    const common = { questions, onFinish: finish }
    return (
      <div style={{ padding: 12 }}>
        {type === 'next-move' && <NextMoveQuiz {...common} />}
        {type === 'name' && <NameQuiz {...common} />}
        {type === 'reorder' && <ReorderQuiz {...common} />}
      </div>
    )
  }

  return (
    <div style={{ padding: 12 }}>
      <h2>クイズ</h2>
      <p style={{ margin: '8px 0 4px', color: '#666' }}>種類</p>
      <div className="variation-chips">
        {TYPES.map((t) => (
          <button key={t.id} data-testid={`type-${t.id}`} onClick={() => setType(t.id)} aria-pressed={type === t.id}>{t.label}</button>
        ))}
      </div>
      <p style={{ margin: '12px 0 4px', color: '#666' }}>範囲</p>
      <div className="variation-chips">
        <button data-testid="range-all" onClick={() => setRange('all')} aria-pressed={range === 'all'}>全オープニング</button>
        {categories.map((c) => (
          <button key={c} data-testid={`range-${c}`} onClick={() => setRange(c)} aria-pressed={range === c}>{c}</button>
        ))}
      </div>
      <div className="study-controls" style={{ marginTop: 16 }}>
        <button data-testid="start" onClick={start}>スタート ▶</button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/screens/QuizScreen.test.jsx`
Expected: PASS

- [ ] **Step 5: 全体テストとビルドを確認**

Run: `npx vitest run` then `npm run build`
Expected: 全テスト PASS、`dist/` 生成成功。

- [ ] **Step 6: コミット**

```bash
git add src/screens/QuizScreen.jsx src/screens/QuizScreen.test.jsx src/styles.css
git commit -m "feat: add QuizScreen with setup, play, and results"
```

---

## Self-Review 結果

**Spec coverage（Plan 2 設計 §に対して）:**
- §2 AppShell/TabBar → Task 7 ✅／MatchEngine → Task 2 ✅／QuizEngine → Task 3-5 ✅／BoardView interactive → Task 6 ✅／ChessEngine.moveToSan → Task 1 ✅／StudyBoard 3モード → Task 8-10 ✅／QuizScreen → Task 13 ✅／NextMove/Name/Reorder → Task 9/11/12 ✅
- §3 ナビ（Home/クイズ、/quiz ルート）→ Task 7 ✅
- §4.1 次の一手（盤ドラッグ・白黒両対応・不正解ハイライト）→ Task 3・6・9 ✅
- §4.2 名前当て（4択・誤答生成）→ Task 4・11 ✅（誤答プールは opening＋variation 名。curated が2オープリングのため4択に満たない場合は「あるだけ」）
- §4.3 並べ替え（順にタップ・盤が進む）→ Task 5・12 ✅
- §4.4 セッション（種類＋範囲→N問→スコア→復習導線）→ Task 5・13 ✅
- §4.5 学習盤の一手クイズ（当該定跡のみ）→ Task 9 ✅
- §5 探索（matchLine 常時表示・定跡外表示）→ Task 2・10 ✅
- §8 エラー（非合法は無反応／誤タップ弾く／問題不足表示／定跡外穏やか）→ Task 9・12・13・10 ✅
- §9 テスト方針（ロジック単体＋画面結合、ドラッグは onMove 直呼び）→ 全 Task ✅

**Placeholder scan:** プレースホルダなし。Task 7 の QuizScreen 仮実装は Task 13 で正式実装に置換する旨を明記（意図的な段階導入）。

**Type consistency:** Question 形（`type/openingId/variationId/prompt/payload`）は Task 3-5 と Task 9/11/12 で一致。payload キー（next-move: `fen/answerFrom/answerTo/answerSan/sideToMove`、name: `moves/choices/answerIndex`、reorder: `orderedSans/shuffledSans`）は生成側と UI 側で一致。`buildQuizSession({type,openings,count,rng})`・`matchLine(sanMoves)`・`enumerateLines(opening)`・`moveToSan(fen,from,to)`・`BoardView({interactive,onMove})` のシグネチャは参照箇所と一致。`onFinish(correct,total)` は全クイズ UI と QuizScreen で一致。

**既知の割り切り（設計と整合、実装者向けメモ）:**
- 名前当ての選択肢はオープニング名＋バリエーション名プールから。curated 増加（将来）で自然に4択が安定する。
- reorder のチップ testid は SAN 一意前提（現 curated では成立）。重複が出たら `chip-<index>` へ。
- 成りはクイーン固定（`moveToSan`）。現行 curated のオープリング範囲に成りは無い。
