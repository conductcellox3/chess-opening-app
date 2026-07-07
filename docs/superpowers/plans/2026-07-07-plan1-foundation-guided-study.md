# Plan 1: 基盤とガイド学習 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** オープニングを選んでチェス盤で手順をなぞり、バリエーションを切り替えながら日本語コメント付きで学べる、動く PWA の基盤を作る。

**Architecture:** React + Vite の SPA。盤面ロジックは chess.js を薄くラップした純粋関数 `ChessEngine` に集約し UI から分離する。オープニングデータは手作り JSON（curated）を共通の内部形式（幹＋バリエーション木）へ正規化して `OpeningStore` が供給。`BoardView` は react-chessboard の表示専用ラッパー、`StudyBoard` がガイド操作とバリエーション切替を束ねる。ロジック層は Vitest で TDD。

**Tech Stack:** React 18 / Vite 5 / react-router-dom 6 / chess.js 1 / react-chessboard 4 / Vitest 2 / @testing-library/react。JavaScript（JSX、TypeScript は使わない）。パッケージマネージャは npm。

## Global Constraints

- 言語は JavaScript（`.js` / `.jsx`）。TypeScript は使わない。
- パッケージマネージャは npm（`package-lock.json` をコミットする）。
- 依存バージョン下限（`package.json` に正確に記載）:
  - `react` ^18.3.1 / `react-dom` ^18.3.1
  - `react-router-dom` ^6.26.0
  - `chess.js` ^1.0.0
  - `react-chessboard` ^4.7.2
  - dev: `vite` ^5.4.0 / `@vitejs/plugin-react` ^4.3.0 / `vitest` ^2.0.0 / `jsdom` ^24.0.0 / `@testing-library/react` ^16.0.0 / `@testing-library/jest-dom` ^6.4.0
- chess.js は ESM 名前付きエクスポート `import { Chess } from 'chess.js'`。SAN 文字列を `game.move('e4')` に渡す。**不正手は例外を投げる**（v1 系）。
- SAN 手順の配列だけを保持し、FEN はデータに保存しない（実行時に算出）。
- UI 文言・オープニング名・解説はすべて日本語。
- 対象はスマホ縦向き。`index.html` の viewport は `width=device-width, initial-scale=1, viewport-fit=cover`。

### 共通の正規化データ形式（全タスクが参照する内部型）

```jsonc
// NormalizedOpening
{
  "id": "italian-game",
  "name": "イタリアン・ゲーム",
  "eco": "C50-C54",
  "category": "1.e4 e5 (オープンゲーム)",
  "summary": "…",
  "source": "curated",              // 'curated' | 'dictionary'
  "trunk": ["e4", "e5", "Nf3", "Nc6", "Bc4"],   // 共通の幹（SAN）
  "comments": { "5": "…" },          // 幹の 1-based 手番号 → 日本語
  "variations": [
    { "id": "giuoco-piano", "name": "ジウオコ・ピアノ",
      "fromPly": 5, "moves": ["Bc5", "c3", "Nf6"],
      "comments": { "1": "…" } }     // バリエーション内 1-based → 日本語
  ]
}
```

### Plan 1 のスコープ外（後続計画）

- 辞典画面・Lichess データセット取込・お気に入り・PWA/オフライン → Plan 3
- 一手クイズ／探索モード・横断クイズタブ → Plan 2
- Plan 1 の `OpeningStore` は **curated のみ**を読む（dictionary 読込は Plan 3 で追加）。

---

## File Structure

- `package.json`, `package-lock.json`, `vite.config.js`, `index.html`, `.gitignore` — プロジェクト雛形
- `src/main.jsx` — React エントリ
- `src/App.jsx` — ルーティング
- `src/engine/ChessEngine.js` — chess.js ラッパー（純粋関数） + `src/engine/ChessEngine.test.js`
- `src/data/openingModel.js` — 正規化・手順解決 + `src/data/openingModel.test.js`
- `src/data/OpeningStore.js` — curated 読込・検索 + `src/data/OpeningStore.test.js`
- `src/curated/italian-game.json`, `src/curated/sicilian-defense.json` — 手作りオープニングデータ
- `src/curated/index.js` — curated JSON を集約 export
- `src/components/BoardView.jsx` — 盤表示ラッパー
- `src/screens/StudyBoard.jsx` — 学習盤（ガイドモード）+ `src/screens/StudyBoard.test.jsx`
- `src/screens/Home.jsx` — Home 画面
- `src/styles.css` — 最小スタイル
- `src/test/setup.js` — testing-library セットアップ

---

## Task 1: プロジェクト雛形（Vite + React + Vitest）

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `.gitignore`, `src/main.jsx`, `src/App.jsx`, `src/styles.css`, `src/test/setup.js`, `src/smoke.test.js`

**Interfaces:**
- Produces: `App`（default export, React コンポーネント）。`npm test`（vitest run）と `npm run dev`（vite）が動作する。

- [ ] **Step 1: `package.json` を作成**

```json
{
  "name": "chess-opening-app",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "chess.js": "^1.0.0",
    "react": "^18.3.1",
    "react-chessboard": "^4.7.2",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.4.0",
    "@testing-library/react": "^16.0.0",
    "@vitejs/plugin-react": "^4.3.0",
    "jsdom": "^24.0.0",
    "vite": "^5.4.0",
    "vitest": "^2.0.0"
  }
}
```

- [ ] **Step 2: 依存をインストール**

Run: `npm install`
Expected: `node_modules` と `package-lock.json` が生成され、エラーなく完了。

- [ ] **Step 3: `vite.config.js` を作成（Vitest 設定込み）**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
})
```

- [ ] **Step 4: `src/test/setup.js` を作成**

```js
import '@testing-library/jest-dom'
```

- [ ] **Step 5: `index.html` を作成**

```html
<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>チェス オープニング学習</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 6: `.gitignore` を作成**

```gitignore
node_modules
dist
.DS_Store
*.local
```

- [ ] **Step 7: `src/styles.css` を作成（最小）**

```css
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #f5f5f5; color: #222; }
#root { max-width: 480px; margin: 0 auto; min-height: 100vh; background: #fff; }
button { font: inherit; }
```

- [ ] **Step 8: `src/App.jsx`（プレースホルダ）を作成**

```jsx
export default function App() {
  return <h1>チェス オープニング学習</h1>
}
```

- [ ] **Step 9: `src/main.jsx` を作成**

```jsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 10: スモークテスト `src/smoke.test.js` を作成**

```js
import { describe, it, expect } from 'vitest'

describe('toolchain', () => {
  it('runs vitest', () => {
    expect(1 + 1).toBe(2)
  })
})
```

- [ ] **Step 11: テストを実行して通ることを確認**

Run: `npm test`
Expected: PASS（1 passed）

- [ ] **Step 12: dev サーバが起動することを確認**

Run: `npm run build`
Expected: `dist/` が生成されエラーなく完了（起動確認の代わりにビルド成功で担保）。

- [ ] **Step 13: コミット**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + Vitest project"
```

---

## Task 2: ChessEngine（手順→局面の算出）

**Files:**
- Create: `src/engine/ChessEngine.js`, `src/engine/ChessEngine.test.js`

**Interfaces:**
- Consumes: `chess.js` の `{ Chess }`。
- Produces:
  - `START_FEN: string` — 標準初期局面 FEN。
  - `buildLine(sanMoves: string[]): Step[]` — `Step = { fen: string, san: string|null, from: string|null, to: string|null }`。返り値の長さは `sanMoves.length + 1`。index 0 は初期局面（`san/from/to` は null）、index i は i 手目適用後の局面と、その手の from/to マス。不正手があれば `Error` を投げる。
  - `isLegalSan(fen: string, san: string): boolean` — 与えた局面でその SAN 手が合法かを返す（例外を投げず真偽値）。

- [ ] **Step 1: 失敗するテストを書く `src/engine/ChessEngine.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { START_FEN, buildLine, isLegalSan } from './ChessEngine.js'

describe('buildLine', () => {
  it('returns start position as index 0 with null move', () => {
    const steps = buildLine(['e4', 'e5'])
    expect(steps).toHaveLength(3)
    expect(steps[0].fen).toBe(START_FEN)
    expect(steps[0].san).toBeNull()
    expect(steps[0].from).toBeNull()
  })

  it('records fen, san, from and to for each move', () => {
    const steps = buildLine(['e4'])
    expect(steps[1].san).toBe('e4')
    expect(steps[1].from).toBe('e2')
    expect(steps[1].to).toBe('e4')
    expect(steps[1].fen).toContain('rnbqkbnr/pppppppp')
  })

  it('throws on an illegal move', () => {
    expect(() => buildLine(['e5'])).toThrow()
  })
})

describe('isLegalSan', () => {
  it('returns true for a legal move', () => {
    expect(isLegalSan(START_FEN, 'e4')).toBe(true)
  })
  it('returns false for an illegal move', () => {
    expect(isLegalSan(START_FEN, 'e5')).toBe(false)
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認**

Run: `npx vitest run src/engine/ChessEngine.test.js`
Expected: FAIL（`START_FEN` などが未定義）

- [ ] **Step 3: 最小実装 `src/engine/ChessEngine.js` を書く**

```js
import { Chess } from 'chess.js'

export const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

/**
 * SAN 手順を順に適用し、各局面の情報を返す。
 * @param {string[]} sanMoves
 * @returns {{fen:string, san:string|null, from:string|null, to:string|null}[]}
 */
export function buildLine(sanMoves) {
  const game = new Chess()
  const steps = [{ fen: game.fen(), san: null, from: null, to: null }]
  for (const san of sanMoves) {
    const move = game.move(san) // 不正手なら例外
    steps.push({ fen: game.fen(), san: move.san, from: move.from, to: move.to })
  }
  return steps
}

/**
 * 指定局面でその SAN 手が合法か。
 * @param {string} fen
 * @param {string} san
 * @returns {boolean}
 */
export function isLegalSan(fen, san) {
  const game = new Chess(fen)
  try {
    game.move(san)
    return true
  } catch {
    return false
  }
}
```

- [ ] **Step 4: テストを実行して通ることを確認**

Run: `npx vitest run src/engine/ChessEngine.test.js`
Expected: PASS（5 passed）

- [ ] **Step 5: コミット**

```bash
git add src/engine/
git commit -m "feat: add ChessEngine buildLine and isLegalSan"
```

---

## Task 3: オープニングデータモデル（正規化・手順解決）＋ curated データ

**Files:**
- Create: `src/data/openingModel.js`, `src/data/openingModel.test.js`
- Create: `src/curated/italian-game.json`, `src/curated/sicilian-defense.json`, `src/curated/index.js`

**Interfaces:**
- Consumes: curated JSON（Global Constraints の NormalizedOpening 形。ただし `source` は無くてよく、`normalizeCurated` が付与）。
- Produces:
  - `normalizeCurated(raw: object): NormalizedOpening` — `raw.moves` を `trunk` にコピー（`raw` が既に `trunk` を持つ場合はそれを優先）、`source:'curated'` を付与、`variations` が無ければ `[]` を補う。
  - `resolveLine(opening: NormalizedOpening, variationId?: string): string[]` — `variationId` 未指定なら `trunk`。指定時は `trunk.slice(0, variation.fromPly).concat(variation.moves)`。未知の id なら `Error`。
  - `resolveComments(opening, variationId?): { [ply:number]: string }` — 幹コメント（絶対 ply）と、選択バリエーションのコメント（絶対 ply = `fromPly + 相対index`）をマージした map。
  - `CURATED_OPENINGS: object[]`（`src/curated/index.js` から）— 生 curated JSON の配列。

- [ ] **Step 1: 失敗するテストを書く `src/data/openingModel.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { normalizeCurated, resolveLine, resolveComments } from './openingModel.js'

const raw = {
  id: 'italian-game',
  name: 'イタリアン・ゲーム',
  eco: 'C50-C54',
  category: '1.e4 e5 (オープンゲーム)',
  summary: 'テスト用',
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
  comments: { 5: 'ビショップを c4 へ' },
  variations: [
    { id: 'giuoco-piano', name: 'ジウオコ・ピアノ', fromPly: 5,
      moves: ['Bc5', 'c3', 'Nf6'], comments: { 1: '静かな展開' } },
  ],
}

describe('normalizeCurated', () => {
  it('copies moves into trunk and tags source', () => {
    const o = normalizeCurated(raw)
    expect(o.trunk).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])
    expect(o.source).toBe('curated')
  })
  it('defaults variations to empty array', () => {
    const o = normalizeCurated({ id: 'x', name: 'x', moves: ['e4'] })
    expect(o.variations).toEqual([])
  })
})

describe('resolveLine', () => {
  it('returns trunk when no variation given', () => {
    expect(resolveLine(normalizeCurated(raw))).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])
  })
  it('splices variation moves at fromPly', () => {
    expect(resolveLine(normalizeCurated(raw), 'giuoco-piano'))
      .toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc5', 'c3', 'Nf6'])
  })
  it('throws on unknown variation id', () => {
    expect(() => resolveLine(normalizeCurated(raw), 'nope')).toThrow()
  })
})

describe('resolveComments', () => {
  it('maps variation comments to absolute plies', () => {
    const c = resolveComments(normalizeCurated(raw), 'giuoco-piano')
    expect(c[5]).toBe('ビショップを c4 へ')  // 幹
    expect(c[6]).toBe('静かな展開')          // fromPly(5) + 相対1
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認**

Run: `npx vitest run src/data/openingModel.test.js`
Expected: FAIL（関数が未定義）

- [ ] **Step 3: 最小実装 `src/data/openingModel.js` を書く**

```js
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
```

- [ ] **Step 4: テストを実行して通ることを確認**

Run: `npx vitest run src/data/openingModel.test.js`
Expected: PASS（7 passed）

- [ ] **Step 5: curated データ `src/curated/italian-game.json` を作成**

```json
{
  "id": "italian-game",
  "name": "イタリアン・ゲーム",
  "eco": "C50-C54",
  "category": "1.e4 e5 (オープンゲーム)",
  "summary": "初心者に最も推奨される古典的オープニング。ビショップを c4 に展開して f7 の弱点を狙い、素早い駒の展開とキャスリングを目指す。",
  "moves": ["e4", "e5", "Nf3", "Nc6", "Bc4"],
  "comments": {
    "1": "中央を占領し、ビショップとクイーンの道を開く最も基本的な初手。",
    "3": "e5 のポーンを攻撃しつつナイトを展開する。",
    "5": "ビショップを c4 へ。相手の弱点 f7 を睨む狙い。ここからバリエーションが分岐する。"
  },
  "variations": [
    {
      "id": "giuoco-piano",
      "name": "ジウオコ・ピアノ",
      "fromPly": 5,
      "moves": ["Bc5", "c3", "Nf6"],
      "comments": {
        "1": "黒も対称形にビショップを展開。『静かなゲーム』の意味どおり穏やかな戦い。",
        "2": "d4 で中央突破を準備する。"
      }
    },
    {
      "id": "evans-gambit",
      "name": "エヴァンス・ギャンビット",
      "fromPly": 5,
      "moves": ["Bc5", "b4"],
      "comments": {
        "2": "b4 のポーンを捨てて、テンポを稼ぎ中央を築く攻撃的なギャンビット。"
      }
    },
    {
      "id": "two-knights",
      "name": "ツー・ナイツ・ディフェンス",
      "fromPly": 5,
      "moves": ["Nf6", "Ng5", "d5"],
      "comments": {
        "1": "ビショップではなくナイトで反撃する積極的な応手。",
        "2": "f7 を直接狙う鋭い一手。"
      }
    }
  ]
}
```

- [ ] **Step 6: curated データ `src/curated/sicilian-defense.json` を作成**

```json
{
  "id": "sicilian-defense",
  "name": "シシリアン・ディフェンス",
  "eco": "B20-B99",
  "category": "1.e4 c5 (セミオープンゲーム)",
  "summary": "白の 1.e4 に対する最も人気で攻撃的な応手。序盤から非対称な形になり、黒が積極的に反撃を狙う。",
  "moves": ["e4", "c5"],
  "comments": {
    "2": "中央を直接受けず、c 筋から反撃する非対称な防御。ここから多数のバリエーションに枝分かれする。"
  },
  "variations": [
    {
      "id": "najdorf",
      "name": "ナジドルフ・バリエーション",
      "fromPly": 2,
      "moves": ["Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
      "comments": {
        "8": "a6 が特徴。b5 の展開や d4 のナイトへの牽制を準備する、シシリアン最有力の一つ。"
      }
    },
    {
      "id": "dragon",
      "name": "ドラゴン・バリエーション",
      "fromPly": 2,
      "moves": ["Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6"],
      "comments": {
        "8": "g6 からビショップを g7 へ。長い対角線を制圧する攻撃的な布陣。"
      }
    },
    {
      "id": "closed",
      "name": "クローズド・シシリアン",
      "fromPly": 2,
      "moves": ["Nc3", "Nc6", "g3"],
      "comments": {
        "1": "白が早い d4 を避け、ゆっくりとした駒組みを目指す穏やかな作戦。"
      }
    }
  ]
}
```

- [ ] **Step 7: `src/curated/index.js` を作成**

```js
import italianGame from './italian-game.json'
import sicilianDefense from './sicilian-defense.json'

export const CURATED_OPENINGS = [italianGame, sicilianDefense]
```

- [ ] **Step 8: curated データの手順が合法であることを検証するテストを追記（`src/data/openingModel.test.js` の末尾）**

```js
import { CURATED_OPENINGS } from '../curated/index.js'
import { buildLine } from '../engine/ChessEngine.js'

describe('curated data is legal', () => {
  for (const raw of CURATED_OPENINGS) {
    const opening = normalizeCurated(raw)
    it(`${opening.id}: trunk is legal`, () => {
      expect(() => buildLine(opening.trunk)).not.toThrow()
    })
    for (const v of opening.variations) {
      it(`${opening.id}/${v.id}: variation line is legal`, () => {
        expect(() => buildLine(resolveLine(opening, v.id))).not.toThrow()
      })
    }
  }
})
```

- [ ] **Step 9: テストを実行して通ることを確認（データの手順ミスをここで検出）**

Run: `npx vitest run src/data/openingModel.test.js`
Expected: PASS（curated の全 trunk / variation が合法）。もし FAIL なら該当 JSON の SAN を修正して再実行。

- [ ] **Step 10: コミット**

```bash
git add src/data/openingModel.js src/data/openingModel.test.js src/curated/
git commit -m "feat: add opening model normalization and curated data"
```

---

## Task 4: OpeningStore（curated 読込・取得）

**Files:**
- Create: `src/data/OpeningStore.js`, `src/data/OpeningStore.test.js`

**Interfaces:**
- Consumes: `CURATED_OPENINGS`（`src/curated/index.js`）、`normalizeCurated`（`openingModel.js`）。
- Produces:
  - `loadOpenings(): NormalizedOpening[]` — 全 curated を正規化して返す。
  - `getOpeningById(id: string): NormalizedOpening | undefined`
  - `getFeaturedOpenings(): NormalizedOpening[]` — Home 掲載用。Plan 1 では全 curated を返す。

- [ ] **Step 1: 失敗するテストを書く `src/data/OpeningStore.test.js`**

```js
import { describe, it, expect } from 'vitest'
import { loadOpenings, getOpeningById, getFeaturedOpenings } from './OpeningStore.js'

describe('OpeningStore', () => {
  it('loads and normalizes curated openings', () => {
    const all = loadOpenings()
    expect(all.length).toBeGreaterThanOrEqual(2)
    expect(all.every((o) => o.source === 'curated')).toBe(true)
    expect(all.every((o) => Array.isArray(o.trunk))).toBe(true)
  })
  it('finds an opening by id', () => {
    expect(getOpeningById('italian-game').name).toBe('イタリアン・ゲーム')
  })
  it('returns undefined for unknown id', () => {
    expect(getOpeningById('does-not-exist')).toBeUndefined()
  })
  it('returns featured openings for Home', () => {
    expect(getFeaturedOpenings().length).toBeGreaterThanOrEqual(2)
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認**

Run: `npx vitest run src/data/OpeningStore.test.js`
Expected: FAIL（関数が未定義）

- [ ] **Step 3: 最小実装 `src/data/OpeningStore.js` を書く**

```js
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
```

- [ ] **Step 4: テストを実行して通ることを確認**

Run: `npx vitest run src/data/OpeningStore.test.js`
Expected: PASS（4 passed）

- [ ] **Step 5: コミット**

```bash
git add src/data/OpeningStore.js src/data/OpeningStore.test.js
git commit -m "feat: add OpeningStore for loading curated openings"
```

---

## Task 5: BoardView（盤表示ラッパー）

**Files:**
- Create: `src/components/BoardView.jsx`, `src/components/BoardView.test.jsx`

**Interfaces:**
- Consumes: `react-chessboard` の `{ Chessboard }`。
- Produces: `BoardView`（default export）。Props:
  - `fen: string`（必須）— 表示する局面。
  - `orientation: 'white' | 'black'`（既定 `'white'`）。
  - `lastMove: { from: string, to: string } | null`（既定 null）— ハイライト対象。
  - ルート要素に `data-testid="board"` と、現在 FEN を持つ `data-fen={fen}` を付与（テスト用に FEN を検証可能にする）。盤自体はドラッグ不可（`arePiecesDraggable={false}`）。

- [ ] **Step 1: 失敗するテストを書く `src/components/BoardView.test.jsx`**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import BoardView from './BoardView.jsx'
import { START_FEN } from '../engine/ChessEngine.js'

describe('BoardView', () => {
  it('exposes the current fen via data-fen', () => {
    render(<BoardView fen={START_FEN} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認**

Run: `npx vitest run src/components/BoardView.test.jsx`
Expected: FAIL（`BoardView` が存在しない）

- [ ] **Step 3: 最小実装 `src/components/BoardView.jsx` を書く**

```jsx
import { Chessboard } from 'react-chessboard'

const HIGHLIGHT = { background: 'rgba(255, 213, 79, 0.5)' }

/**
 * 盤表示専用ラッパー。
 * @param {{fen:string, orientation?:'white'|'black', lastMove?:{from:string,to:string}|null}} props
 */
export default function BoardView({ fen, orientation = 'white', lastMove = null }) {
  const squareStyles = lastMove
    ? { [lastMove.from]: HIGHLIGHT, [lastMove.to]: HIGHLIGHT }
    : {}
  return (
    <div data-testid="board" data-fen={fen}>
      <Chessboard
        position={fen}
        boardOrientation={orientation}
        arePiecesDraggable={false}
        customSquareStyles={squareStyles}
      />
    </div>
  )
}
```

- [ ] **Step 4: テストを実行して通ることを確認**

Run: `npx vitest run src/components/BoardView.test.jsx`
Expected: PASS（1 passed）

- [ ] **Step 5: コミット**

```bash
git add src/components/BoardView.jsx src/components/BoardView.test.jsx
git commit -m "feat: add BoardView chessboard wrapper"
```

---

## Task 6: StudyBoard（ガイドモード＋バリエーション切替）

**Files:**
- Create: `src/screens/StudyBoard.jsx`, `src/screens/StudyBoard.test.jsx`

**Interfaces:**
- Consumes: `getOpeningById`（OpeningStore）、`resolveLine`/`resolveComments`（openingModel）、`buildLine`（ChessEngine）、`BoardView`、`useParams`（react-router-dom）。
- Produces: `StudyBoard`（default export）。ルート `"/study/:openingId"` で表示。
  - 幹→バリエーションの手順を `buildLine` で局面列に変換し、現在 ply を state で保持。
  - コントロール: 戻る（`◀`, testid `prev`）/進む（`▶`, testid `next`）/自動再生（testid `autoplay`）/盤反転（testid `flip`）。
  - バリエーション選択チップ（各 `data-testid={"var-" + variation.id}`、幹に戻る `var-trunk`）。切替時は ply を 0 にリセット。
  - 現在 ply のコメントを `data-testid="comment"` に表示（無ければオープニングの summary か空）。
  - オープニングが見つからなければ「オープニングが見つかりません」を表示。

- [ ] **Step 1: 失敗するテストを書く `src/screens/StudyBoard.test.jsx`**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { START_FEN } from '../engine/ChessEngine.js'
import StudyBoard from './StudyBoard.jsx'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/study/:openingId" element={<StudyBoard />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('StudyBoard guided mode', () => {
  it('starts at the initial position', () => {
    renderAt('/study/italian-game')
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })

  it('advances the position when pressing next', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('board')).not.toHaveAttribute('data-fen', START_FEN)
  })

  it('goes back to start with prev', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('next'))
    fireEvent.click(screen.getByTestId('prev'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })

  it('does not advance past the end of the line', () => {
    renderAt('/study/italian-game')
    // 幹は 5 手。6 回押しても壊れない
    for (let i = 0; i < 8; i++) fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('board')).toBeInTheDocument()
  })

  it('switches variation and resets to start', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('next'))
    fireEvent.click(screen.getByTestId('var-giuoco-piano'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })

  it('shows an opening comment at the right ply', () => {
    renderAt('/study/italian-game')
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('comment').textContent).toContain('f7')
  })

  it('shows a not-found message for unknown opening', () => {
    renderAt('/study/nope')
    expect(screen.getByText('オープニングが見つかりません')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認**

Run: `npx vitest run src/screens/StudyBoard.test.jsx`
Expected: FAIL（`StudyBoard` が存在しない）

- [ ] **Step 3: 最小実装 `src/screens/StudyBoard.jsx` を書く**

```jsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getOpeningById } from '../data/OpeningStore.js'
import { resolveLine, resolveComments } from '../data/openingModel.js'
import { buildLine } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function StudyBoard() {
  const { openingId } = useParams()
  const opening = getOpeningById(openingId)

  const [variationId, setVariationId] = useState(undefined)
  const [ply, setPly] = useState(0)
  const [orientation, setOrientation] = useState('white')
  const [playing, setPlaying] = useState(false)

  const steps = useMemo(() => {
    if (!opening) return []
    return buildLine(resolveLine(opening, variationId))
  }, [opening, variationId])

  const comments = useMemo(() => {
    if (!opening) return {}
    return resolveComments(opening, variationId)
  }, [opening, variationId])

  const atEnd = ply >= steps.length - 1
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!playing) return
    if (atEnd) { setPlaying(false); return }
    intervalRef.current = setInterval(() => {
      setPly((p) => Math.min(p + 1, steps.length - 1))
    }, 900)
    return () => clearInterval(intervalRef.current)
  }, [playing, atEnd, steps.length])

  if (!opening) {
    return <p style={{ padding: 16 }}>オープニングが見つかりません</p>
  }

  const current = steps[ply]
  const lastMove = current.from ? { from: current.from, to: current.to } : null
  const commentText = comments[ply] ?? (ply === 0 ? opening.summary : '')

  function selectVariation(id) {
    setVariationId(id)
    setPly(0)
    setPlaying(false)
  }

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ margin: '4px 0' }}>{opening.name}</h2>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0' }}>
        <button data-testid="var-trunk"
          onClick={() => selectVariation(undefined)}
          aria-pressed={!variationId}>幹</button>
        {opening.variations.map((v) => (
          <button key={v.id} data-testid={`var-${v.id}`}
            onClick={() => selectVariation(v.id)}
            aria-pressed={variationId === v.id}>{v.name}</button>
        ))}
      </div>

      <BoardView fen={current.fen} orientation={orientation} lastMove={lastMove} />

      <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <button data-testid="prev" onClick={() => setPly((p) => Math.max(p - 1, 0))}>◀</button>
        <button data-testid="autoplay" onClick={() => setPlaying((v) => !v)}>
          {playing ? '⏸' : '▶自動'}
        </button>
        <button data-testid="next"
          onClick={() => setPly((p) => Math.min(p + 1, steps.length - 1))}>▶</button>
        <button data-testid="flip"
          onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>盤反転</button>
      </div>

      <p style={{ fontSize: 13, color: '#666' }}>{ply} / {steps.length - 1} 手目</p>
      <p data-testid="comment" style={{ minHeight: '3em' }}>{commentText}</p>
    </div>
  )
}
```

- [ ] **Step 4: テストを実行して通ることを確認**

Run: `npx vitest run src/screens/StudyBoard.test.jsx`
Expected: PASS（7 passed）

- [ ] **Step 5: コミット**

```bash
git add src/screens/StudyBoard.jsx src/screens/StudyBoard.test.jsx
git commit -m "feat: add StudyBoard guided mode with variation switching"
```

---

## Task 7: Home 画面とルーティング

**Files:**
- Create: `src/screens/Home.jsx`, `src/screens/Home.test.jsx`
- Modify: `src/App.jsx`（プレースホルダを置換）

**Interfaces:**
- Consumes: `getFeaturedOpenings`（OpeningStore）、`Link`（react-router-dom）。
- Produces:
  - `Home`（default export）— 主要オープニングをカード表示。各カードは `Link` で `/study/:id` に遷移。カードに名前・カテゴリ・summary の抜粋を表示。
  - `App`（更新）— `BrowserRouter` + `Routes`。`/`→Home、`/study/:openingId`→StudyBoard。

- [ ] **Step 1: Home の失敗するテストを書く `src/screens/Home.test.jsx`**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from './Home.jsx'

describe('Home', () => {
  it('lists featured openings with links to study', () => {
    render(<MemoryRouter><Home /></MemoryRouter>)
    const link = screen.getByRole('link', { name: /イタリアン・ゲーム/ })
    expect(link).toHaveAttribute('href', '/study/italian-game')
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認**

Run: `npx vitest run src/screens/Home.test.jsx`
Expected: FAIL（`Home` が存在しない）

- [ ] **Step 3: 最小実装 `src/screens/Home.jsx` を書く**

```jsx
import { Link } from 'react-router-dom'
import { getFeaturedOpenings } from '../data/OpeningStore.js'

export default function Home() {
  const openings = getFeaturedOpenings()
  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ fontSize: 20 }}>主要オープニング</h1>
      <div style={{ display: 'grid', gap: 10 }}>
        {openings.map((o) => (
          <Link key={o.id} to={`/study/${o.id}`}
            style={{ textDecoration: 'none', color: 'inherit' }}>
            <div style={{ border: '1px solid #ddd', borderRadius: 10, padding: 12 }}>
              <div style={{ fontWeight: 'bold' }}>{o.name}</div>
              <div style={{ fontSize: 12, color: '#888' }}>{o.category}</div>
              <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
                {o.summary.slice(0, 60)}…
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: テストを実行して通ることを確認**

Run: `npx vitest run src/screens/Home.test.jsx`
Expected: PASS（1 passed）

- [ ] **Step 5: `src/App.jsx` をルーティングに置換**

```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './screens/Home.jsx'
import StudyBoard from './screens/StudyBoard.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/study/:openingId" element={<StudyBoard />} />
      </Routes>
    </BrowserRouter>
  )
}
```

- [ ] **Step 6: 全テストを実行して通ることを確認**

Run: `npm test`
Expected: PASS（全ファイルの全テストが green）

- [ ] **Step 7: 本番ビルドが通ることを確認**

Run: `npm run build`
Expected: `dist/` が生成されエラーなく完了。

- [ ] **Step 8: 手動確認（任意だが推奨）**

Run: `npm run dev` → ブラウザで `http://localhost:5173` を開く。
Expected: Home に2つのカード → イタリアンを開く → ▶で手が進み盤が動く → バリエーションチップで切替 → 盤反転が効く。

- [ ] **Step 9: コミット**

```bash
git add src/screens/Home.jsx src/screens/Home.test.jsx src/App.jsx
git commit -m "feat: add Home screen and app routing"
```

---

## Self-Review 結果

**Spec coverage（Plan 1 の範囲に対して）:**
- Home（主要オープニング掲載）→ Task 7 ✅
- 学習盤ガイドモード（進む/戻る/自動再生/盤反転）→ Task 6 ✅
- 学習盤内バリエーション切替 → Task 6（チップ＋ resolveLine）✅
- 各手の日本語コメント → Task 3（resolveComments）+ Task 6 表示 ✅
- 主要オープニング＝手作り木構造データ → Task 3（curated JSON）✅
- 盤面ロジックを chess.js で実行時算出（FEN 非保存）→ Task 2 ✅
- 責務分離（ChessEngine / OpeningStore / BoardView / StudyBoard）→ Task 2,4,5,6 ✅
- ロジック層 TDD（Vitest）→ 全タスク test-first ✅
- 辞典 / クイズ / 探索 / お気に入り / PWA → **意図的に Plan 2・3 へ**（スコープ外に明記）

**Placeholder scan:** プレースホルダなし。全ステップに実コード・実コマンド・期待結果を記載。

**Type consistency:** `NormalizedOpening` の `trunk`/`variations`/`comments`、`Step` の `{fen,san,from,to}`、`resolveLine(opening, variationId)`・`resolveComments(opening, variationId)`・`buildLine(sanMoves)`・`getOpeningById(id)` のシグネチャはタスク間で一致。BoardView の props（`fen`/`orientation`/`lastMove`）は StudyBoard の呼び出しと一致。

**注意点（実装者向け）:** react-chessboard は v4 系 API（`position` prop）を前提。もし `npm install` で v5 系が入った場合は `package.json` を `"react-chessboard": "4.7.2"`（キャレット無し）に固定して再インストールすること。
