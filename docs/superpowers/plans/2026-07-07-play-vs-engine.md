# コンピュータ対局（Play vs Engine） Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 学習盤の現局面から、弱・中・強を選べる Stockfish（シングルスレッド WASM・オフライン可）を相手に対局でき、何手でも巻き戻して別の変化を試せるようにする。

**Architecture:** ロジック（`uciToMove`/`gameStatus`/`applyMove` 成り対応、`EngineService` の UCI プロトコル）は純粋・差し替え可能にして Vitest で TDD。実 Stockfish は `stockfish` npm の lite-single ビルドを `public/engine/` に同梱し Web Worker で実行、Service Worker でプリキャッシュしてオフライン対応。`PlayVsEngine` が局面履歴＋分岐を持つ対局UI。StudyBoard のガイド/探索から「この局面から対局」で入る。

**Tech Stack:** React 18 / Vite 5 / chess.js 1 / stockfish（lite-single WASM）/ vite-plugin-pwa / Vitest 2 / @testing-library/react。JavaScript（JSX、TS 不使用）。npm。

## Global Constraints

- 言語は JavaScript（`.js` / `.jsx`）。TypeScript は使わない。テストは `npx vitest run <file>` をフォアグラウンドで。UI 文言は日本語。
- 依存追加は `stockfish`（実行時エンジン）。`npm install` はこのマシンの SSL 環境のため `NODE_OPTIONS=--use-system-ca`。
- 実エンジンは**シングルスレッド lite-single ビルド**（SharedArrayBuffer/COOP・COEP 不要、GitHub Pages 可）。実 Worker/WASM はユニットテスト対象外。ロジックは注入した**モックで**テストする。
- エンジンとの通信は UCI テキスト（`uci`/`uciok`/`isready`/`readyok`/`setoption name Skill Level value N`/`position fen <FEN>`/`go movetime <ms>`/`bestmove <uci>`）。
- 難易度: 弱=Skill 2・300ms / 中=Skill 8・600ms / 強=Skill 18・1200ms。
- GitHub Pages のサブパス配信のため、Worker とアセットは `import.meta.env.BASE_URL` を前提に読む。
- SAN 手順配列のみ保持（FEN は実行時算出／局面履歴としては FEN を保持）。
- Git 識別子はインライン。`--no-verify` 禁止。

### 既存インターフェース（変更しないもの / 拡張対象）

- `src/engine/ChessEngine.js`: `START_FEN`、`buildLine`、`isLegalSan`、`moveToSan(fen,from,to)`、`applyMove(fen,from,to)`（→ 成り引数を追加）。**`uciToMove`/`gameStatus` を追加**。
- `src/components/BoardView.jsx`: `fen`/`orientation`/`lastMove`/`interactive`/`onMove(from,to)`（タップ移動＋ドラッグ）。
- `src/screens/study/GuideMode.jsx` / `ExploreMode.jsx`: 現局面 `current.fen` を持つ。**「対局」ボタンを追加**。
- `src/screens/StudyBoard.jsx`: モードシェル（guide/quiz/explore を `mode` で切替、`key={openingId}`）。**play モードを追加**。
- `src/data/UserData.js`: `getFavorites`/`isFavorite`/`toggleFavorite`。**難易度の get/set を追加**。
- `vite.config.js`: VitePWA（Vitest 時は無効化、base はモード別）。**workbox に wasm と容量上限を追加**。

### スコープ外（将来）

- マルチスレッド/フル NNUE、評価バー・解析、初期局面からのフル対局。

---

## File Structure

- `src/engine/ChessEngine.js`（変更: `uciToMove`/`gameStatus`/`applyMove` 成り）＋ test 追記。
- `src/engine/EngineService.js`（新）＋ `src/engine/EngineService.test.js` — UCI ラッパー＋難易度定義（Worker は注入）。
- `src/engine/createEngine.js`（新）— 実 Worker を生成して EngineService を返す本番用ファクトリ（テスト対象外）。
- `public/engine/`（同梱）— stockfish lite-single の js/wasm。
- `src/screens/PlayVsEngine.jsx`（新）＋ `src/screens/PlayVsEngine.test.jsx` — 対局UI（履歴＋分岐）。
- `src/screens/study/GuideMode.jsx` / `ExploreMode.jsx`（変更: 対局ボタン）。
- `src/screens/StudyBoard.jsx`（変更: play モード）＋ test 追記。
- `src/data/UserData.js`（変更: 難易度）＋ test 追記。
- `vite.config.js`（変更: workbox wasm/容量）。

---

## Task 1: ChessEngine 追加（uciToMove / gameStatus / applyMove 成り対応）

**Files:**
- Modify: `src/engine/ChessEngine.js`, `src/engine/ChessEngine.test.js`（追記）

**Interfaces:**
- Produces:
  - `uciToMove(uci: string): {from:string, to:string, promotion?: string}` — `'e2e4'`→`{from:'e2',to:'e4'}`、`'e7e8q'`→`{from:'e7',to:'e8',promotion:'q'}`。
  - `gameStatus(fen: string): {over: boolean, result: string|null}` — chess.js の終局判定。`result` は `'checkmate'|'stalemate'|'draw'|null`（勝者の言語化は UI 側）。
  - `applyMove(fen, from, to, promotion = 'q'): {san, fen}|null` — 既存に `promotion` 引数を追加（既定 `'q'`、既存呼び出しは不変）。

- [ ] **Step 1: 失敗するテストを追記（ChessEngine.test.js）**

```js
import { uciToMove, gameStatus } from './ChessEngine.js'

describe('uciToMove', () => {
  it('parses a normal move', () => {
    expect(uciToMove('e2e4')).toEqual({ from: 'e2', to: 'e4' })
  })
  it('parses a promotion move', () => {
    expect(uciToMove('e7e8q')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' })
  })
})

describe('gameStatus', () => {
  it('reports not over for the start position', () => {
    expect(gameStatus(START_FEN)).toEqual({ over: false, result: null })
  })
  it('detects checkmate (fool\'s mate)', () => {
    // 1.f3 e5 2.g4 Qh4#
    const fen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'
    expect(gameStatus(fen)).toEqual({ over: true, result: 'checkmate' })
  })
})

describe('applyMove promotion', () => {
  it('promotes to the requested piece', () => {
    // 白ポーン b7、黒キング e8 とは無関係な単純な成り局面
    const fen = '8/P7/8/8/8/8/8/k6K w - - 0 1'
    const r = applyMove(fen, 'a7', 'a8', 'q')
    expect(r.san).toBe('a8=Q+')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/engine/ChessEngine.test.js`
Expected: FAIL（未定義 / 署名不一致）

- [ ] **Step 3: 実装（ChessEngine.js）**

`applyMove` を差し替え、2関数を追記:

```js
/**
 * from→to を適用し {san, fen} を返す（既定の成りはクイーン）。非合法なら null。
 */
export function applyMove(fen, from, to, promotion = 'q') {
  const game = new Chess(fen)
  try {
    const move = game.move({ from, to, promotion })
    return { san: move.san, fen: game.fen() }
  } catch {
    return null
  }
}

/** UCI 手を {from,to,promotion?} に分解 */
export function uciToMove(uci) {
  const move = { from: uci.slice(0, 2), to: uci.slice(2, 4) }
  if (uci.length > 4) move.promotion = uci.slice(4, 5)
  return move
}

/** 終局判定 */
export function gameStatus(fen) {
  const game = new Chess(fen)
  if (game.isCheckmate()) return { over: true, result: 'checkmate' }
  if (game.isStalemate()) return { over: true, result: 'stalemate' }
  if (game.isDraw()) return { over: true, result: 'draw' }
  return { over: false, result: null }
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/engine/ChessEngine.test.js`
Expected: PASS（既存の applyMove/moveToSan 系も継続）

- [ ] **Step 5: コミット**

```bash
git add src/engine/ChessEngine.js src/engine/ChessEngine.test.js
git commit -m "feat: add uciToMove, gameStatus, and applyMove promotion arg"
```

---

## Task 2: EngineService（UCI ラッパー＋難易度、Worker 注入）

**Files:**
- Create: `src/engine/EngineService.js`, `src/engine/EngineService.test.js`

**Interfaces:**
- Produces:
  - `DIFFICULTIES` — `{ weak:{label:'弱',skill:2,movetime:300}, medium:{label:'中',skill:8,movetime:600}, strong:{label:'強',skill:18,movetime:1200} }`。
  - `createEngineService(worker): { init(): Promise<void>, setSkill(level:number): void, bestMove(fen:string, {movetime:number}): Promise<string>, dispose(): void }` — `worker` は `{ postMessage(str), onmessage, terminate() }` を持つ（本番は Web Worker、テストはモック）。UCI テキストを送受信し、`bestmove <uci>` の uci を解決する。

- [ ] **Step 1: 失敗するテストを書く（EngineService.test.js）**

```js
import { describe, it, expect, vi } from 'vitest'
import { createEngineService, DIFFICULTIES } from './EngineService.js'

// UCI に応答するフェイク Worker
function fakeWorker() {
  const w = {
    onmessage: null,
    sent: [],
    postMessage(cmd) {
      this.sent.push(cmd)
      const reply = (line) => this.onmessage && this.onmessage({ data: line })
      if (cmd === 'uci') reply('uciok')
      else if (cmd === 'isready') reply('readyok')
      else if (cmd.startsWith('go')) reply('bestmove e2e4')
    },
    terminate() { this.terminated = true },
  }
  return w
}

describe('EngineService', () => {
  it('defines weak/medium/strong difficulties', () => {
    expect(DIFFICULTIES.weak.skill).toBe(2)
    expect(DIFFICULTIES.strong.label).toBe('強')
  })
  it('initializes and returns a best move', async () => {
    const w = fakeWorker()
    const eng = createEngineService(w)
    await eng.init()
    eng.setSkill(8)
    const mv = await eng.bestMove('startpos-fen', { movetime: 100 })
    expect(mv).toBe('e2e4')
    expect(w.sent).toContain('uci')
    expect(w.sent.some((c) => c.startsWith('setoption name Skill Level'))).toBe(true)
    expect(w.sent.some((c) => c.startsWith('position fen startpos-fen'))).toBe(true)
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/engine/EngineService.test.js`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装（EngineService.js）**

```js
export const DIFFICULTIES = {
  weak: { label: '弱', skill: 2, movetime: 300 },
  medium: { label: '中', skill: 8, movetime: 600 },
  strong: { label: '強', skill: 18, movetime: 1200 },
}

/**
 * UCI エンジンの薄いラッパー。worker は {postMessage, onmessage, terminate}。
 * @param {{postMessage:Function, onmessage:Function, terminate:Function}} worker
 */
export function createEngineService(worker) {
  let waiter = null // { match:(line)=>any|undefined, resolve }
  worker.onmessage = (e) => {
    const line = typeof e.data === 'string' ? e.data : ''
    if (waiter) {
      const value = waiter.match(line)
      if (value !== undefined) {
        const w = waiter
        waiter = null
        w.resolve(value)
      }
    }
  }
  function send(cmd) { worker.postMessage(cmd) }
  function await_(match) {
    return new Promise((resolve) => { waiter = { match, resolve } })
  }

  return {
    async init() {
      send('uci')
      await await_((l) => (l === 'uciok' ? true : undefined))
      send('isready')
      await await_((l) => (l === 'readyok' ? true : undefined))
    },
    setSkill(level) {
      send(`setoption name Skill Level value ${level}`)
    },
    async bestMove(fen, { movetime }) {
      send(`position fen ${fen}`)
      send(`go movetime ${movetime}`)
      return await_((l) => {
        const m = l.match(/^bestmove\s+(\S+)/)
        return m ? m[1] : undefined
      })
    },
    dispose() { worker.terminate() },
  }
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/engine/EngineService.test.js`
Expected: PASS（2 passed）

- [ ] **Step 5: コミット**

```bash
git add src/engine/EngineService.js src/engine/EngineService.test.js
git commit -m "feat: add EngineService UCI wrapper and difficulty presets"
```

---

## Task 3: Stockfish 同梱 ＋ 本番ファクトリ ＋ PWA プリキャッシュ

**Files:**
- Create: `src/engine/createEngine.js`, `public/engine/`（同梱ファイル）
- Modify: `vite.config.js`, `package.json`（依存）

**Interfaces:**
- Consumes: `createEngineService`（Task 2）。
- Produces: `createEngine(): EngineService` — 実 Worker（`import.meta.env.BASE_URL + 'engine/<lite-single>.js'`）を生成し `createEngineService` に渡す。テスト対象外。

- [ ] **Step 1: stockfish を導入**

Run: `NODE_OPTIONS=--use-system-ca npm install stockfish`
Expected: 追加完了。

- [ ] **Step 2: lite-single のファイルを public/engine/ に同梱**

`node_modules/stockfish/src/` 配下から `*lite-single*`（`.js` と `.wasm`、`.map` は不要）を探し、`public/engine/` にコピーする。実際のファイル名を確認して控える（例: `stockfish-16.1-lite-single.js` / `.wasm`）。

Run（bash、ファイル名は環境のものに合わせる）:
```bash
mkdir -p public/engine
cp node_modules/stockfish/src/*lite-single*.js public/engine/ 2>/dev/null || true
cp node_modules/stockfish/src/*lite-single*.wasm public/engine/ 2>/dev/null || true
ls -la public/engine/
```
Expected: `public/engine/` に lite-single の `.js` と `.wasm` が入る（合計 ~7MB）。入っていなければ `find node_modules/stockfish -name '*lite-single*'` で場所を特定してコピー。

- [ ] **Step 3: createEngine.js を実装（実 Worker 生成）**

`<ENGINE_JS>` は Step 2 で確認した実ファイル名に置き換える。

```js
import { createEngineService } from './EngineService.js'

// public/engine/ に同梱した lite-single Worker を base パス込みで読み込む。
const ENGINE_URL = import.meta.env.BASE_URL + 'engine/<ENGINE_JS>'

/** 本番用: 実 Stockfish Worker を起動して EngineService を返す */
export function createEngine() {
  const worker = new Worker(ENGINE_URL)
  return createEngineService(worker)
}
```

- [ ] **Step 4: vite.config.js の workbox に wasm と容量上限を追加**

`workbox` の `globPatterns` に `wasm` が含まれることを確認し（既に `{js,css,html,svg,json,woff2}` なら `wasm` を追加）、`maximumFileSizeToCacheInBytes` を `10 * 1024 * 1024` に引き上げる。該当箇所を次に:

```js
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,json,woff2,wasm}'],
            maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
            navigateFallback: base + 'index.html',
          },
```

- [ ] **Step 5: ビルドしてエンジンが同梱・プリキャッシュされることを確認**

Run: `NODE_OPTIONS=--use-system-ca npm run build`
Expected: `dist/engine/` に js/wasm が出力され、`dist/sw.js`（または precache manifest）に `engine/<...>.js` と `.wasm` が含まれる。`npx vitest run` も全緑（PWA は Vitest 無効なので影響なし）。

Run（確認）: `grep -o "engine/[^\"']*" dist/sw.js | sort -u`
Expected: engine の js と wasm が列挙される。

- [ ] **Step 6: コミット（同梱ファイルも含める）**

```bash
git add package.json package-lock.json public/engine src/engine/createEngine.js vite.config.js
git commit -m "feat: vendor single-threaded Stockfish and precache for offline"
```

---

## Task 4: PlayVsEngine（対局UI・履歴＋分岐）

**Files:**
- Create: `src/screens/PlayVsEngine.jsx`, `src/screens/PlayVsEngine.test.jsx`

**Interfaces:**
- Consumes: `applyMove`/`gameStatus`（ChessEngine）、`uciToMove`（ChessEngine）、`BoardView`、`DIFFICULTIES`（EngineService）。
- Produces: `PlayVsEngine({ initialFen, engine, onExit, initialDifficulty })`:
  - `engine` は `{ init, setSkill, bestMove, dispose }`（本番は `createEngine()`、テストはモック）。
  - **局面履歴** `history`（FEN 配列、先頭 = `initialFen`）＋ `index`。あなたの手番側は `initialFen` の手番。
  - あなたが指す（`BoardView` interactive・`data-testid="board"`）→ `applyMove` → もし `index` が末尾でなければ末尾まで切り捨てて分岐 → 履歴に push → `gameStatus` → 未終局なら `engine.bestMove(fen)` → `uciToMove`+`applyMove` → push → あなたの手番。応答待ちは `data-testid="thinking"` を表示し盤を非 interactive に。
  - コントロール: `back`（◀ index を1減）/`forward`（▶ index を1増、末尾まで）/`restart`（履歴を initialFen だけに）/`flip`（盤反転）。難易度セレクタ（`diff-weak`/`diff-medium`/`diff-strong`、選択で `engine.setSkill`）。`onExit` で `exit`（学習に戻る）。
  - 終局時（現在 index の局面が終局）に `data-testid="result"` を表示。
  - `useEffect` で `engine.init()`＋初期難易度の `setSkill`、アンマウントで `engine.dispose()`。

- [ ] **Step 1: 失敗するテストを書く（PlayVsEngine.test.jsx）**

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { START_FEN } from '../engine/ChessEngine.js'
import PlayVsEngine from './PlayVsEngine.jsx'

// BoardView をモックして onMove を叩けるボタンに
vi.mock('../components/BoardView.jsx', () => ({
  default: ({ fen, onMove, interactive }) => (
    <div data-testid="board" data-fen={fen} data-interactive={String(interactive)}>
      <button data-testid="play-e4" onClick={() => onMove('e2', 'e4')}>e4</button>
      <button data-testid="play-nf3" onClick={() => onMove('g1', 'f3')}>Nf3</button>
    </div>
  ),
}))

function mockEngine(reply = 'e7e5') {
  return {
    init: vi.fn().mockResolvedValue(undefined),
    setSkill: vi.fn(),
    bestMove: vi.fn().mockResolvedValue(reply),
    dispose: vi.fn(),
  }
}

describe('PlayVsEngine', () => {
  it('plays your move then the engine replies', async () => {
    const engine = mockEngine('e7e5')
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} />)
    fireEvent.click(screen.getByTestId('play-e4'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalled())
    // エンジンの e7e5 が適用され、黒ポーンが e5 に動いた局面になっている
    await waitFor(() =>
      expect(screen.getByTestId('board').getAttribute('data-fen')).toContain(' w ')
    )
  })
  it('rewinds with back and branches on a new move', async () => {
    const engine = mockEngine('e7e5')
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} />)
    fireEvent.click(screen.getByTestId('play-e4'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalledTimes(1))
    // 2手戻す → 初期局面
    fireEvent.click(screen.getByTestId('back'))
    fireEvent.click(screen.getByTestId('back'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
    // 別の手（Nf3）を指すと分岐して続行（エンジン再応手）
    fireEvent.click(screen.getByTestId('play-nf3'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalledTimes(2))
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/screens/PlayVsEngine.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装（PlayVsEngine.jsx）**

```jsx
import { useEffect, useState } from 'react'
import { applyMove, uciToMove, gameStatus } from '../engine/ChessEngine.js'
import { DIFFICULTIES } from '../engine/EngineService.js'
import BoardView from '../components/BoardView.jsx'

const RESULT_LABEL = { checkmate: '詰み', stalemate: 'ステイルメイト', draw: '引き分け' }

export default function PlayVsEngine({ initialFen, engine, onExit, initialDifficulty = 'medium' }) {
  const [history, setHistory] = useState([initialFen])
  const [index, setIndex] = useState(0)
  const [thinking, setThinking] = useState(false)
  const [orientation, setOrientation] = useState(initialFen.includes(' w ') ? 'white' : 'black')
  const [difficulty, setDifficulty] = useState(initialDifficulty)

  useEffect(() => {
    let alive = true
    engine.init().then(() => {
      if (alive) engine.setSkill(DIFFICULTIES[difficulty].skill)
    })
    return () => { alive = false; engine.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fen = history[index]
  const status = gameStatus(fen)
  const yourTurn = orientation === (fen.includes(' w ') ? 'white' : 'black')
  const canMove = !thinking && !status.over && yourTurn && index === history.length - 1

  async function handleMove(from, to) {
    if (thinking || status.over) return
    const applied = applyMove(fen, from, to)
    if (!applied) return
    // 過去局面からの手なら先を切り捨てて分岐
    const base = history.slice(0, index + 1)
    const next = [...base, applied.fen]
    setHistory(next)
    setIndex(next.length - 1)
    if (gameStatus(applied.fen).over) return
    // エンジン応手
    setThinking(true)
    const uci = await engine.bestMove(applied.fen, { movetime: DIFFICULTIES[difficulty].movetime })
    const m = uciToMove(uci)
    const eng = applyMove(applied.fen, m.from, m.to, m.promotion)
    setThinking(false)
    if (eng) {
      setHistory((h) => [...h, eng.fen])
      setIndex((i) => i + 1)
    }
  }

  function changeDifficulty(key) {
    setDifficulty(key)
    engine.setSkill(DIFFICULTIES[key].skill)
  }

  const atLast = index === history.length - 1

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0' }}>
        <button data-testid="exit" onClick={onExit}>← 学習に戻る</button>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#666' }} data-testid="thinking">
          {thinking ? '考え中…' : ''}
        </span>
      </div>

      <div className="variation-chips">
        {Object.entries(DIFFICULTIES).map(([key, d]) => (
          <button key={key} data-testid={`diff-${key}`} onClick={() => changeDifficulty(key)}
            aria-pressed={difficulty === key}>{d.label}</button>
        ))}
      </div>

      <p data-testid="result" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {status.over ? `対局終了：${RESULT_LABEL[status.result] ?? ''}` : ''}
      </p>

      <BoardView fen={fen} orientation={orientation} interactive={canMove} onMove={handleMove} />

      <div className="study-controls">
        <button data-testid="back" onClick={() => setIndex((i) => Math.max(i - 1, 0))}>◀</button>
        <button data-testid="forward" onClick={() => setIndex((i) => Math.min(i + 1, history.length - 1))}>▶</button>
        <button data-testid="restart" onClick={() => { setHistory([initialFen]); setIndex(0); setThinking(false) }}>最初から</button>
        <button data-testid="flip" onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>盤反転</button>
      </div>
      {!atLast && <p style={{ fontSize: 12, color: '#888' }}>過去の局面を表示中。ここで指すと新しい変化になります。</p>}
    </div>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/screens/PlayVsEngine.test.jsx`
Expected: PASS（2 passed）

- [ ] **Step 5: コミット**

```bash
git add src/screens/PlayVsEngine.jsx src/screens/PlayVsEngine.test.jsx
git commit -m "feat: add PlayVsEngine with history rewind and branching"
```

---

## Task 5: StudyBoard 配線 ＋ 難易度の永続化

**Files:**
- Modify: `src/data/UserData.js`, `src/data/UserData.test.js`（追記）
- Modify: `src/screens/study/GuideMode.jsx`, `src/screens/study/ExploreMode.jsx`
- Modify: `src/screens/StudyBoard.jsx`, `src/screens/StudyBoard.test.jsx`（追記）

**Interfaces:**
- Consumes: `PlayVsEngine`、`createEngine`（本番）、`getDifficulty`/`setDifficulty`（UserData）。
- Produces:
  - `UserData`: `getDifficulty(): string`（既定 `'medium'`）、`setDifficulty(key): void`（localStorage `chess-app:difficulty`）。
  - GuideMode / ExploreMode: 「🤖 この局面から対局」ボタン（`data-testid="play-from-here"`）。押すと `onPlayFromHere(current.fen)` を呼ぶ（props で受ける）。
  - StudyBoard: `playFen` state を持ち、guide/explore から `onPlayFromHere` で受けて `mode='play'` に。play モードで `PlayVsEngine`（`initialFen={playFen}`、`engine={createEngine()}`、`initialDifficulty={getDifficulty()}`、`onExit={() => setMode('guide')}`）を描画。難易度変更時に `setDifficulty` で保存。

- [ ] **Step 1: UserData に難易度を追加（TDD）— 失敗テストを追記（UserData.test.js）**

```js
import { getDifficulty, setDifficulty } from './UserData.js'

describe('UserData difficulty', () => {
  it('defaults to medium and persists a choice', () => {
    expect(getDifficulty()).toBe('medium')
    setDifficulty('strong')
    expect(getDifficulty()).toBe('strong')
  })
})
```

- [ ] **Step 2: 失敗を確認 → 実装（UserData.js に追記）**

Run: `npx vitest run src/data/UserData.test.js` （FAIL を確認）、その後追記:

```js
const DIFF_KEY = 'chess-app:difficulty'

export function getDifficulty() {
  try {
    return localStorage.getItem(DIFF_KEY) || 'medium'
  } catch {
    return 'medium'
  }
}

export function setDifficulty(key) {
  try {
    localStorage.setItem(DIFF_KEY, key)
  } catch {
    /* 保存失敗は無視 */
  }
}
```

Run: `npx vitest run src/data/UserData.test.js`（PASS）

- [ ] **Step 3: GuideMode / ExploreMode に対局ボタンを追加**

両ファイルに props `onPlayFromHere` を受け、現局面の fen を渡すボタンを盤の近く（コントロール付近）に追加。GuideMode は `current`（`steps[ply]`）、ExploreMode は `current`（`steps[steps.length-1]`）の `.fen` を使う。各 `.study-controls` の直後あたりに:

```jsx
      {onPlayFromHere && (
        <div style={{ margin: '8px 0' }}>
          <button data-testid="play-from-here" onClick={() => onPlayFromHere(current.fen)}>
            🤖 この局面からコンピュータと対局
          </button>
        </div>
      )}
```

（GuideMode / ExploreMode それぞれの関数シグネチャに `onPlayFromHere` を追加。既存の描画は不変。）

- [ ] **Step 4: StudyBoard に play モードを追加**

`src/screens/StudyBoard.jsx` を更新:

```jsx
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { getOpeningById } from '../data/OpeningStore.js'
import GuideMode from './study/GuideMode.jsx'
import ExploreMode from './study/ExploreMode.jsx'
import NextMoveQuiz from '../quiz/NextMoveQuiz.jsx'
import PlayVsEngine from './PlayVsEngine.jsx'
import { buildQuizSession } from '../quiz/QuizEngine.js'
import { createEngine } from '../engine/createEngine.js'
import { getDifficulty, setDifficulty } from '../data/UserData.js'

const MODES = [
  { id: 'guide', label: '📖 ガイド' },
  { id: 'quiz', label: '✍️ 一手クイズ' },
  { id: 'explore', label: '🔍 探索' },
]

export default function StudyBoard() {
  const { openingId } = useParams()
  const opening = getOpeningById(openingId)
  const [mode, setMode] = useState('guide')
  const [playFen, setPlayFen] = useState(null)

  if (!opening) {
    return <p style={{ padding: 16 }}>オープニングが見つかりません</p>
  }

  function startPlay(fen) {
    setPlayFen(fen)
    setMode('play')
  }

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ margin: '4px 0' }}>{opening.name}</h2>
      {mode !== 'play' && (
        <div className="mode-tabs">
          {MODES.map((m) => (
            <button key={m.id} data-testid={`mode-${m.id}`}
              onClick={() => setMode(m.id)} aria-pressed={mode === m.id}>{m.label}</button>
          ))}
        </div>
      )}
      {mode === 'guide' && <GuideMode key={openingId} opening={opening} onPlayFromHere={startPlay} />}
      {mode === 'quiz' && (
        <NextMoveQuiz key={openingId}
          questions={buildQuizSession({ type: 'next-move', openings: [opening], count: 5 })}
          onFinish={() => setMode('guide')} />
      )}
      {mode === 'explore' && <ExploreMode key={openingId} opening={opening} onPlayFromHere={startPlay} />}
      {mode === 'play' && playFen && (
        <PlayVsEngine key={playFen} initialFen={playFen} engine={createEngine()}
          initialDifficulty={getDifficulty()} onExit={() => setMode('guide')} />
      )}
    </div>
  )
}
```

（注: 難易度の保存は、PlayVsEngine の難易度変更に合わせて反映したい場合、PlayVsEngine に `onDifficultyChange` を足して `setDifficulty` を呼ぶ拡張が可能。まずは初期難易度を `getDifficulty()` で読むところまで。）

- [ ] **Step 5: StudyBoard のテストを追記（play モード遷移）**

`src/screens/StudyBoard.test.jsx` に、PlayVsEngine と createEngine をモックして「対局ボタンで play モードに入る」ことを検証:

```jsx
vi.mock('../engine/createEngine.js', () => ({ createEngine: () => ({ init: () => Promise.resolve(), setSkill: () => {}, bestMove: () => Promise.resolve('e7e5'), dispose: () => {} }) }))
vi.mock('./PlayVsEngine.jsx', () => ({ default: () => <div data-testid="play-screen">対局</div> }))

it('enters play mode from the guide button', () => {
  renderAt('/study/italian-game')
  fireEvent.click(screen.getByTestId('play-from-here'))
  expect(screen.getByTestId('play-screen')).toBeInTheDocument()
})
```

（`vi` を import に追加。既存の render ヘルパを使用。）

- [ ] **Step 6: 全体テストとビルドを確認**

Run: `npx vitest run` then `NODE_OPTIONS=--use-system-ca npm run build`
Expected: 全テスト PASS、`dist/` 生成成功（engine 同梱・プリキャッシュ）。

- [ ] **Step 7: コミット**

```bash
git add src/data/UserData.js src/data/UserData.test.js src/screens/study/GuideMode.jsx src/screens/study/ExploreMode.jsx src/screens/StudyBoard.jsx src/screens/StudyBoard.test.jsx
git commit -m "feat: wire play-vs-engine mode into study board with difficulty persistence"
```

---

## Self-Review 結果

**Spec coverage（設計 §に対して）:**
- §3 入口・対局の流れ（現局面から・手番側・考え中ロック・結果）→ Task 4・5 ✅
- §3 コントロール（巻き戻し◀/やり直し▶/最初から/盤反転/難易度）＋分岐 → Task 4 ✅
- §4 エンジン統合（EngineService・難易度マッピング）→ Task 2 ✅
- §5 コンポーネント（uciToMove/gameStatus/applyMove 成り・PlayVsEngine・StudyBoard 配線）→ Task 1・4・5 ✅
- §6 オフライン/PWA（wasm 同梱・プリキャッシュ・容量上限）→ Task 3 ✅
- §7 エラー・エッジ（非合法無反応・手番ロック・巻き戻し分岐・終局後）→ Task 4 ✅
- §8 テスト方針（ロジック単体＋モックエンジン結合）→ 全 Task ✅

**Placeholder scan:** `<ENGINE_JS>`/`<lite-single>` は Task 3 Step 2 で実ファイル名を確認して差し替える手順を明記（プレースホルダではなく手順）。他に未定事項なし。

**Type consistency:** `createEngineService(worker)` が返す `{init,setSkill,bestMove,dispose}` は EngineService／createEngine／PlayVsEngine／StudyBoard モックで一致。`uciToMove`→`{from,to,promotion?}`、`applyMove(fen,from,to,promotion)`、`gameStatus(fen)→{over,result}` は Task 1 定義と Task 4 使用で一致。`DIFFICULTIES` のキー（weak/medium/strong）と `diff-<key>`／`getDifficulty` 既定 medium は一致。`onPlayFromHere(fen)`／`startPlay`／`playFen`／`PlayVsEngine({initialFen,engine,onExit,initialDifficulty})` は一致。

**実装者向けメモ:**
- Task 3 の実ファイル名（例 `stockfish-16.1-lite-single.js`）を確認して createEngine.js の `<ENGINE_JS>` に反映すること。
- 本番の Worker は同一オリジン＋base パス配下から読むため CORS/ヘッダ不要。実エンジンの動作はビルド＋手動（オフライン含む）で確認する。
