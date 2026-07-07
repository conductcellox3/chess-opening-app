# Plan 3a: 辞典（Dictionary） Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lichess のオープニングデータ（同梱済み TSV）から辞典 JSON を生成し、検索＋カテゴリ絞りで数千件を辿って既存の学習盤で学べる 📖 辞典タブと、学習盤の外部リンクを追加する。

**Architecture:** ビルド前スクリプトで `data-src/lichess-openings/*.tsv` → `src/data/dictionary.json` を生成（同梱、ネット不要）。変換ロジックは純関数として Vitest で TDD。`OpeningStore` を拡張し辞典エントリも共通の正規化形（`source:'dictionary'`, `trunk=moves`, `variations:[]`）で提供、`getOpeningById` は curated→dictionary の順で探し既存の `/study/:id` を再利用。辞典画面は検索/カテゴリで絞り込む。外部リンクは純関数 `detailUrl` で決定。

**Tech Stack:** React 18 / Vite 5 / react-router-dom 6 / chess.js 1 / Vitest 2 / @testing-library/react。JavaScript（JSX、TS 不使用）。npm。Node スクリプトは ESM（`.mjs`）。

## Global Constraints

- 言語は JavaScript（`.js` / `.jsx` / `.mjs`）。TypeScript は使わない。
- 依存追加なし（chess.js は既存）。`npm install` 済み。テストは `npx vitest run <file>` を**フォアグラウンド**で。
- 辞典データは同梱の `data-src/lichess-openings/{a,b,c,d,e}.tsv`（列 `eco / name / pgn`、タブ区切り、ヘッダ行あり、約3733行）。**ビルド・実行時にネット不要**。
- SAN 手順の配列だけを保持（FEN は保存しない）。UI 文言は日本語。
- 辞典 ID は `dict-` 接頭辞で curated と衝突させない。
- 外部リンクは新しいタブ（`target="_blank" rel="noopener noreferrer"`）。
- Git 識別子はインライン: `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -m "..."`。`--no-verify` 禁止。

### 既存インターフェース（変更しないもの / 拡張対象）

- `src/data/openingModel.js`: `normalizeCurated(raw)`、`resolveLine`、`resolveComments`、`enumerateLines`。**本計画で `normalizeDictionary` を追加**。
- `src/data/OpeningStore.js`: `loadOpenings()`、`getOpeningById(id)`、`getFeaturedOpenings()`。**本計画で辞典対応に拡張**。
- 正規化オープニング形: `{id, name, eco, category, summary, source, trunk:[], comments:{}, variations:[]}`。辞典は加えて `nameEn`/`refUrl` を持つ。
- `src/components/TabBar.jsx`: 現在 🏠 Home / 🧩 クイズ。**本計画で 📖 辞典を追加**。
- `src/App.jsx`: AppShell 配下に `/`、`/study/:openingId`、`/quiz`、`/quiz/play`。**本計画で `/dictionary` を追加**。
- `src/screens/StudyBoard.jsx`: シェル（getOpeningById で解決、モードタブ）。**本計画で「もっと詳しく」リンクを追加**。

### スコープ外（後続 Plan 3b / 3c）

- お気に入り（⭐）→ 3b。PWA/オフライン → 3c。辞典の木構造化・全件日本語名 → 将来。

---

## File Structure

- `scripts/ja-openings.js`（新）— 主要系統の日本語名マッピング。
- `scripts/dictionaryBuild.js`（新）— 変換の純関数（PGN→SAN、カテゴリ、slug、エントリ生成）＋ `scripts/dictionaryBuild.test.js`。
- `scripts/build-dictionary.mjs`（新）— TSV 読み込み→検証→`src/data/dictionary.json` 出力。
- `src/data/dictionary.json`（生成・同梱）＋ `src/data/dictionary.test.js`（生成物の健全性テスト）。
- `src/data/openingModel.js`（変更: `normalizeDictionary` 追加）＋ test 追記。
- `src/data/OpeningStore.js`（変更: 辞典読込・検索・カテゴリ）＋ test 追記。
- `src/data/detailUrl.js`（新）＋ `src/data/detailUrl.test.js`。
- `src/screens/DictionaryScreen.jsx`（新）＋ `src/screens/DictionaryScreen.test.jsx`。
- `src/components/TabBar.jsx`（変更）＋ test 更新。`src/App.jsx`（変更）。`src/styles.css`（追記）。
- `src/screens/StudyBoard.jsx`（変更: 外部リンク）＋ `src/screens/StudyBoard.test.jsx`（追記）。

---

## Task 1: 辞典変換の純関数 ＋ 日本語名マッピング

**Files:**
- Create: `scripts/ja-openings.js`, `scripts/dictionaryBuild.js`, `scripts/dictionaryBuild.test.js`

**Interfaces:**
- Produces:
  - `pgnToSans(pgn: string): string[]` — PGN の手番号を除去し SAN 配列に。
  - `categoryOf(sans: string[]): string` — 初手からカテゴリ（`'1.e4系'|'1.d4系'|'1.c4系'|'1.Nf3系'|'その他'`）。
  - `slugify(text: string): string` — 英数字以外を `-` に、小文字化。
  - `buildEntry(eco, name, sans, jaMap): {id, eco, name, nameJa?, category, moves, refUrl?}`。
  - `JA_OPENINGS`（`scripts/ja-openings.js`）— `{ [englishFamily]: { ja: string, refUrl?: string } }`。

- [ ] **Step 1: 失敗するテストを書く（dictionaryBuild.test.js）**

```js
import { describe, it, expect } from 'vitest'
import { pgnToSans, categoryOf, slugify, buildEntry } from './dictionaryBuild.js'
import { JA_OPENINGS } from './ja-openings.js'

describe('pgnToSans', () => {
  it('strips move numbers and returns SAN list', () => {
    expect(pgnToSans('1. e4 c5 2. Nf3 d6')).toEqual(['e4', 'c5', 'Nf3', 'd6'])
  })
  it('handles black-only continuation dots', () => {
    expect(pgnToSans('1. e4 e5 2... Nc6')).toEqual(['e4', 'e5', 'Nc6'])
  })
})

describe('categoryOf', () => {
  it('classifies by first move', () => {
    expect(categoryOf(['e4', 'c5'])).toBe('1.e4系')
    expect(categoryOf(['d4', 'd5'])).toBe('1.d4系')
    expect(categoryOf(['c4'])).toBe('1.c4系')
    expect(categoryOf(['Nf3'])).toBe('1.Nf3系')
    expect(categoryOf(['b3'])).toBe('その他')
    expect(categoryOf([])).toBe('その他')
  })
})

describe('slugify', () => {
  it('lowercases and dashes non-alphanumerics', () => {
    expect(slugify("Sicilian Defense: Najdorf, English Attack")).toBe('sicilian-defense-najdorf-english-attack')
  })
})

describe('buildEntry', () => {
  it('builds a dictionary entry with japanese name for a known family', () => {
    const e = buildEntry('B90', 'Sicilian Defense: Najdorf Variation', ['e4', 'c5', 'Nf3'], JA_OPENINGS)
    expect(e.id).toBe('dict-b90-sicilian-defense-najdorf-variation')
    expect(e.eco).toBe('B90')
    expect(e.name).toBe('Sicilian Defense: Najdorf Variation')
    expect(e.nameJa).toBe('シシリアン・ディフェンス：Najdorf Variation')
    expect(e.category).toBe('1.e4系')
    expect(e.moves).toEqual(['e4', 'c5', 'Nf3'])
  })
  it('omits nameJa for an unknown family', () => {
    const e = buildEntry('A00', 'Amar Opening', ['Nh3'], JA_OPENINGS)
    expect(e.nameJa).toBeUndefined()
  })
})

describe('JA_OPENINGS', () => {
  it('maps the major families', () => {
    expect(JA_OPENINGS['Sicilian Defense'].ja).toBe('シシリアン・ディフェンス')
    expect(JA_OPENINGS['French Defense'].ja).toBe('フレンチ・ディフェンス')
    expect(Object.keys(JA_OPENINGS).length).toBeGreaterThanOrEqual(30)
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run scripts/dictionaryBuild.test.js`
Expected: FAIL（モジュール未作成）

- [ ] **Step 3: `scripts/ja-openings.js` を作成**

```js
// 主要オープニング系統の日本語名（英語ファミリー名 → 日本語）。
// refUrl は任意（日本語の直リンク）。未設定なら detailUrl が日本語検索にフォールバックする。
export const JA_OPENINGS = {
  'Sicilian Defense': { ja: 'シシリアン・ディフェンス' },
  'Ruy Lopez': { ja: 'ルイ・ロペス' },
  'French Defense': { ja: 'フレンチ・ディフェンス' },
  'Italian Game': { ja: 'イタリアン・ゲーム' },
  "Queen's Gambit Declined": { ja: 'クイーンズ・ギャンビット・ディクラインド' },
  "Queen's Gambit Accepted": { ja: 'クイーンズ・ギャンビット・アクセプテッド' },
  "Queen's Gambit": { ja: 'クイーンズ・ギャンビット' },
  'English Opening': { ja: 'イングリッシュ・オープニング' },
  "King's Gambit Accepted": { ja: 'キングス・ギャンビット・アクセプテッド' },
  "King's Gambit Declined": { ja: 'キングス・ギャンビット・ディクラインド' },
  "King's Indian Defense": { ja: 'キングス・インディアン・ディフェンス' },
  'Caro-Kann Defense': { ja: 'カロ・カン・ディフェンス' },
  'Nimzo-Indian Defense': { ja: 'ニムゾ・インディアン・ディフェンス' },
  "Queen's Pawn Game": { ja: 'クイーンズ・ポーン・ゲーム' },
  "King's Pawn Game": { ja: 'キングス・ポーン・ゲーム' },
  'Semi-Slav Defense': { ja: 'セミスラフ・ディフェンス' },
  'Slav Defense': { ja: 'スラフ・ディフェンス' },
  'Dutch Defense': { ja: 'ダッチ・ディフェンス' },
  'Benoni Defense': { ja: 'ベノニ・ディフェンス' },
  'Grünfeld Defense': { ja: 'グリュンフェルト・ディフェンス' },
  'Alekhine Defense': { ja: 'アレヒン・ディフェンス' },
  'Scotch Game': { ja: 'スコッチ・ゲーム' },
  "Queen's Indian Defense": { ja: 'クイーンズ・インディアン・ディフェンス' },
  'Indian Defense': { ja: 'インディアン・ディフェンス' },
  "Petrov's Defense": { ja: 'ペトロフ・ディフェンス' },
  'Four Knights Game': { ja: 'フォー・ナイツ・ゲーム' },
  'Zukertort Opening': { ja: 'ツッカートート・オープニング' },
  'Scandinavian Defense': { ja: 'スカンジナビアン・ディフェンス' },
  'Philidor Defense': { ja: 'フィリドール・ディフェンス' },
  'Réti Opening': { ja: 'レティ・オープニング' },
  'Nimzowitsch Defense': { ja: 'ニムゾヴィッチ・ディフェンス' },
  'Vienna Game': { ja: 'ウィーン・ゲーム' },
  "Bishop's Opening": { ja: 'ビショップス・オープニング' },
  'Modern Defense': { ja: 'モダン・ディフェンス' },
  'Catalan Opening': { ja: 'カタラン・オープニング' },
  'Pirc Defense': { ja: 'ピルツ・ディフェンス' },
  'Bird Opening': { ja: 'バード・オープニング' },
  'Tarrasch Defense': { ja: 'タラッシュ・ディフェンス' },
  'Polish Opening': { ja: 'ポーリッシュ・オープニング' },
}
```

- [ ] **Step 4: `scripts/dictionaryBuild.js` を作成**

```js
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
```

- [ ] **Step 5: 通過を確認**

Run: `npx vitest run scripts/dictionaryBuild.test.js`
Expected: PASS（全ケース green）

- [ ] **Step 6: コミット**

```bash
git add scripts/ja-openings.js scripts/dictionaryBuild.js scripts/dictionaryBuild.test.js
git commit -m "feat: add dictionary build pure functions and JA opening map"
```

---

## Task 2: build-dictionary スクリプト ＋ dictionary.json 生成

**Files:**
- Create: `scripts/build-dictionary.mjs`, `src/data/dictionary.json`（生成）, `src/data/dictionary.test.js`
- Modify: `package.json`（`build:dict` スクリプト追加）

**Interfaces:**
- Consumes: `dictionaryBuild.js` の純関数、`JA_OPENINGS`、`chess.js`（合法性検証）、同梱 TSV。
- Produces: `src/data/dictionary.json` — 辞典エントリ配列（各 `{id, eco, name, nameJa?, category, moves, refUrl?}`）。不正手順の行は除外。ID 重複は除外（先勝ち）。

- [ ] **Step 1: `scripts/build-dictionary.mjs` を作成**

```js
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Chess } from 'chess.js'
import { pgnToSans, buildEntry } from './dictionaryBuild.js'
import { JA_OPENINGS } from './ja-openings.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SRC_DIR = join(__dirname, '..', 'data-src', 'lichess-openings')
const OUT = join(__dirname, '..', 'src', 'data', 'dictionary.json')

function isLegal(sans) {
  const game = new Chess()
  try {
    for (const san of sans) game.move(san)
    return true
  } catch {
    return false
  }
}

const entries = []
const seen = new Set()
let skipped = 0
for (const vol of ['a', 'b', 'c', 'd', 'e']) {
  const text = readFileSync(join(SRC_DIR, `${vol}.tsv`), 'utf8')
  const lines = text.split(/\r?\n/).filter(Boolean)
  for (const line of lines.slice(1)) { // skip header
    const [eco, name, pgn] = line.split('\t')
    if (!eco || !name || !pgn) { skipped++; continue }
    const sans = pgnToSans(pgn)
    if (sans.length === 0 || !isLegal(sans)) { skipped++; continue }
    const entry = buildEntry(eco, name, sans, JA_OPENINGS)
    if (seen.has(entry.id)) { skipped++; continue }
    seen.add(entry.id)
    entries.push(entry)
  }
}

writeFileSync(OUT, JSON.stringify(entries) + '\n')
console.log(`dictionary.json: ${entries.length} entries (${skipped} skipped)`)
```

- [ ] **Step 2: `package.json` に build スクリプトを追加**

`"scripts"` に次を追加（既存はそのまま）:

```json
    "build:dict": "node scripts/build-dictionary.mjs",
```

- [ ] **Step 3: スクリプトを実行して dictionary.json を生成**

Run: `node scripts/build-dictionary.mjs`
Expected: `dictionary.json: <約3700> entries (<少数> skipped)` と表示され、`src/data/dictionary.json` が生成される。

- [ ] **Step 4: 生成物の健全性テストを書く（src/data/dictionary.test.js）**

```js
import { describe, it, expect } from 'vitest'
import dictionary from './dictionary.json'
import { buildLine } from '../engine/ChessEngine.js'

describe('dictionary.json', () => {
  it('has thousands of entries', () => {
    expect(dictionary.length).toBeGreaterThan(3000)
  })
  it('every entry has id, eco, name, category and non-empty moves', () => {
    for (const e of dictionary) {
      expect(typeof e.id).toBe('string')
      expect(e.id.startsWith('dict-')).toBe(true)
      expect(typeof e.eco).toBe('string')
      expect(typeof e.name).toBe('string')
      expect(typeof e.category).toBe('string')
      expect(Array.isArray(e.moves) && e.moves.length > 0).toBe(true)
    }
  })
  it('ids are unique', () => {
    const ids = dictionary.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('a sample of lines are legal SAN sequences', () => {
    for (const e of dictionary.slice(0, 200)) {
      expect(() => buildLine(e.moves)).not.toThrow()
    }
  })
  it('contains a known Sicilian Najdorf entry with a japanese name', () => {
    const najdorf = dictionary.find((e) => e.name === 'Sicilian Defense: Najdorf Variation')
    expect(najdorf).toBeTruthy()
    expect(najdorf.nameJa).toContain('シシリアン・ディフェンス')
  })
})
```

- [ ] **Step 5: テストを実行して通ることを確認**

Run: `npx vitest run src/data/dictionary.test.js`
Expected: PASS

- [ ] **Step 6: コミット（生成物も含める）**

```bash
git add scripts/build-dictionary.mjs package.json src/data/dictionary.json src/data/dictionary.test.js
git commit -m "feat: generate bundled dictionary.json from Lichess dataset"
```

---

## Task 3: openingModel.normalizeDictionary

**Files:**
- Modify: `src/data/openingModel.js`、`src/data/openingModel.test.js`（追記）

**Interfaces:**
- Produces: `normalizeDictionary(entry): NormalizedOpening` — `{ id, name: entry.nameJa ?? entry.name, nameEn: entry.name, nameJa: entry.nameJa ?? null, eco, category, summary:'', source:'dictionary', trunk: entry.moves, comments:{}, variations:[], refUrl: entry.refUrl ?? null }`。

- [ ] **Step 1: 失敗するテストを追記（openingModel.test.js）**

```js
import { normalizeDictionary } from './openingModel.js'

describe('normalizeDictionary', () => {
  it('normalizes a dictionary entry, preferring the japanese name for display', () => {
    const o = normalizeDictionary({
      id: 'dict-b90-x', eco: 'B90', name: 'Sicilian Defense: Najdorf Variation',
      nameJa: 'シシリアン・ディフェンス：Najdorf Variation', category: '1.e4系',
      moves: ['e4', 'c5'], refUrl: 'http://x',
    })
    expect(o.source).toBe('dictionary')
    expect(o.name).toBe('シシリアン・ディフェンス：Najdorf Variation') // 表示は日本語優先
    expect(o.nameEn).toBe('Sicilian Defense: Najdorf Variation')
    expect(o.trunk).toEqual(['e4', 'c5'])
    expect(o.variations).toEqual([])
    expect(o.refUrl).toBe('http://x')
  })
  it('falls back to the english name when no japanese name', () => {
    const o = normalizeDictionary({ id: 'dict-a00-x', eco: 'A00', name: 'Amar Opening', category: 'その他', moves: ['Nh3'] })
    expect(o.name).toBe('Amar Opening')
    expect(o.nameJa).toBeNull()
    expect(o.refUrl).toBeNull()
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/data/openingModel.test.js`
Expected: FAIL（`normalizeDictionary` 未定義）

- [ ] **Step 3: 実装を追記（openingModel.js）**

```js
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
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/data/openingModel.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/data/openingModel.js src/data/openingModel.test.js
git commit -m "feat: add normalizeDictionary to opening model"
```

---

## Task 4: OpeningStore を辞典対応に拡張

**Files:**
- Modify: `src/data/OpeningStore.js`、`src/data/OpeningStore.test.js`（追記）

**Interfaces:**
- Consumes: `dictionary.json`、`normalizeDictionary`、`normalizeCurated`。
- Produces（既存 `loadOpenings`/`getFeaturedOpenings` は不変、`getOpeningById` を拡張）:
  - `getOpeningById(id)` — curated を先に探し、無ければ辞典（`dict-` id）を探す。
  - `searchDictionary(query: string, category: string): NormalizedOpening[]` — 辞典を名前（英/日）部分一致（大小無視）＋カテゴリ（`'all'` で全件）で絞って返す（正規化済み、全件・上限なし。表示側で上限）。
  - `getCategories(): string[]` — 辞典の全カテゴリを固定順（`['1.e4系','1.d4系','1.c4系','1.Nf3系','その他']` のうち存在するもの）で返す。

- [ ] **Step 1: 失敗するテストを追記（OpeningStore.test.js）**

```js
import { searchDictionary, getCategories } from './OpeningStore.js'

describe('dictionary in OpeningStore', () => {
  it('finds a dictionary opening by id (with dict- prefix)', () => {
    const najdorf = searchDictionary('Najdorf', 'all')[0]
    expect(najdorf.id.startsWith('dict-')).toBe(true)
    expect(getOpeningById(najdorf.id).source).toBe('dictionary')
  })
  it('still finds curated openings by id', () => {
    expect(getOpeningById('italian-game').source).toBe('curated')
  })
  it('searches by japanese or english name, case-insensitively', () => {
    expect(searchDictionary('sicilian', 'all').length).toBeGreaterThan(0)
    expect(searchDictionary('シシリアン', 'all').length).toBeGreaterThan(0)
  })
  it('filters by category', () => {
    const e4 = searchDictionary('', '1.e4系')
    expect(e4.length).toBeGreaterThan(0)
    expect(e4.every((o) => o.category === '1.e4系')).toBe(true)
  })
  it('returns categories in a fixed order', () => {
    const cats = getCategories()
    expect(cats[0]).toBe('1.e4系')
    expect(cats).toContain('その他')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/data/OpeningStore.test.js`
Expected: FAIL（`searchDictionary`/`getCategories` 未定義）

- [ ] **Step 3: OpeningStore.js を拡張**

既存の import・関数はそのままに、辞典対応を追加（ファイル全体を次で置き換え）:

```js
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
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/data/OpeningStore.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/data/OpeningStore.js src/data/OpeningStore.test.js
git commit -m "feat: extend OpeningStore with dictionary search and lookup"
```

---

## Task 5: detailUrl（外部リンク先の決定）

**Files:**
- Create: `src/data/detailUrl.js`, `src/data/detailUrl.test.js`

**Interfaces:**
- Produces: `detailUrl(opening): string` — `opening.refUrl` があればそれ。無ければ日本語ウェブ検索 URL（`https://www.google.com/search?q=` ＋ `encodeURIComponent((nameJa || name) + ' チェス 定跡')`）。

- [ ] **Step 1: 失敗するテストを書く（detailUrl.test.js）**

```js
import { describe, it, expect } from 'vitest'
import { detailUrl } from './detailUrl.js'

describe('detailUrl', () => {
  it('uses refUrl when present', () => {
    expect(detailUrl({ name: 'X', refUrl: 'https://ja.wikipedia.org/wiki/X' }))
      .toBe('https://ja.wikipedia.org/wiki/X')
  })
  it('falls back to a japanese web search using the japanese name', () => {
    expect(detailUrl({ name: 'Italian Game', nameJa: 'イタリアン・ゲーム' }))
      .toBe('https://www.google.com/search?q=' + encodeURIComponent('イタリアン・ゲーム チェス 定跡'))
  })
  it('uses the english name when no japanese name', () => {
    expect(detailUrl({ name: 'Amar Opening' }))
      .toBe('https://www.google.com/search?q=' + encodeURIComponent('Amar Opening チェス 定跡'))
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/data/detailUrl.test.js`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装（detailUrl.js）**

```js
/**
 * 「もっと詳しく」の外部リンク先を決める。
 * refUrl があればそれ、無ければ日本語ウェブ検索（日本語名優先）。
 * @param {{name:string, nameJa?:string|null, refUrl?:string|null}} opening
 * @returns {string}
 */
export function detailUrl(opening) {
  if (opening.refUrl) return opening.refUrl
  const term = (opening.nameJa || opening.name) + ' チェス 定跡'
  return 'https://www.google.com/search?q=' + encodeURIComponent(term)
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/data/detailUrl.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/data/detailUrl.js src/data/detailUrl.test.js
git commit -m "feat: add detailUrl for external opening links"
```

---

## Task 6: 辞典画面 ＋ 📖 辞典タブ ＋ ルート

**Files:**
- Create: `src/screens/DictionaryScreen.jsx`, `src/screens/DictionaryScreen.test.jsx`
- Modify: `src/components/TabBar.jsx`, `src/components/TabBar.test.jsx`, `src/App.jsx`, `src/styles.css`

**Interfaces:**
- Consumes: `searchDictionary`, `getCategories`（OpeningStore）、`Link`（router）。
- Produces:
  - `DictionaryScreen` — 検索ボックス（`data-testid="dict-search"`）＋カテゴリ chips（`cat-all` / `cat-<name>`）＋結果リスト（各 `Link` で `/study/:id`、`data-testid="dict-item"`）。表示上限 200 件、超過時は件数と「検索で絞ってください」。
  - `TabBar`（更新）— 📖 辞典（`tab-dictionary`, `/dictionary`）を Home とクイズの間に追加。`/dictionary` 配下で辞典タブが `aria-current`。
  - `App`（更新）— `/dictionary` → `DictionaryScreen`。

- [ ] **Step 1: TabBar の失敗テストを追記（TabBar.test.jsx）**

```js
it('links to the dictionary and marks it active on /dictionary', () => {
  render(<MemoryRouter initialEntries={['/dictionary']}><TabBar /></MemoryRouter>)
  expect(screen.getByTestId('tab-dictionary')).toHaveAttribute('href', '/dictionary')
  expect(screen.getByTestId('tab-dictionary')).toHaveAttribute('aria-current', 'page')
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/components/TabBar.test.jsx`
Expected: FAIL（`tab-dictionary` 無し）

- [ ] **Step 3: TabBar.jsx を更新（辞典タブを追加）**

```jsx
import { useLocation, Link } from 'react-router-dom'

export default function TabBar() {
  const { pathname } = useLocation()
  const homeActive = pathname === '/' || pathname.startsWith('/study')
  const dictActive = pathname.startsWith('/dictionary')
  const quizActive = pathname.startsWith('/quiz')
  return (
    <nav className="tab-bar">
      <Link data-testid="tab-home" to="/" aria-current={homeActive ? 'page' : undefined}>
        🏠<span>Home</span>
      </Link>
      <Link data-testid="tab-dictionary" to="/dictionary" aria-current={dictActive ? 'page' : undefined}>
        📖<span>辞典</span>
      </Link>
      <Link data-testid="tab-quiz" to="/quiz" aria-current={quizActive ? 'page' : undefined}>
        🧩<span>クイズ</span>
      </Link>
    </nav>
  )
}
```

- [ ] **Step 4: TabBar テストを実行して通ることを確認**

Run: `npx vitest run src/components/TabBar.test.jsx`
Expected: PASS（既存の home/quiz テストも継続）

- [ ] **Step 5: DictionaryScreen の失敗テストを書く（DictionaryScreen.test.jsx）**

```jsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DictionaryScreen from './DictionaryScreen.jsx'

function renderScreen() {
  return render(<MemoryRouter><DictionaryScreen /></MemoryRouter>)
}

describe('DictionaryScreen', () => {
  it('filters entries by a search query and links to study', () => {
    renderScreen()
    fireEvent.change(screen.getByTestId('dict-search'), { target: { value: 'Najdorf' } })
    const items = screen.getAllByTestId('dict-item')
    expect(items.length).toBeGreaterThan(0)
    // いずれかの項目が Najdorf を含み、/study/dict- へリンク
    const najdorf = items.find((el) => /Najdorf|ナジ|シシリアン/.test(el.textContent))
    expect(najdorf).toBeTruthy()
    expect(najdorf.getAttribute('href')).toMatch(/^\/study\/dict-/)
  })
  it('filters by category chip', () => {
    renderScreen()
    fireEvent.click(screen.getByTestId('cat-1.d4系'))
    const items = screen.getAllByTestId('dict-item')
    expect(items.length).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 6: 失敗を確認**

Run: `npx vitest run src/screens/DictionaryScreen.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 7: DictionaryScreen.jsx を実装**

```jsx
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchDictionary, getCategories } from '../data/OpeningStore.js'

const LIMIT = 200

export default function DictionaryScreen() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const categories = useMemo(() => getCategories(), [])
  const results = useMemo(() => searchDictionary(query, category), [query, category])
  const shown = results.slice(0, LIMIT)

  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ fontSize: 20 }}>📖 辞典</h1>
      <input
        data-testid="dict-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="オープニング名で検索（日本語 / 英語）"
        style={{ width: '100%', padding: 10, fontSize: 15, borderRadius: 8, border: '1px solid #ccc' }}
      />
      <div className="variation-chips" style={{ marginTop: 8 }}>
        <button data-testid="cat-all" onClick={() => setCategory('all')} aria-pressed={category === 'all'}>全て</button>
        {categories.map((c) => (
          <button key={c} data-testid={`cat-${c}`} onClick={() => setCategory(c)} aria-pressed={category === c}>{c}</button>
        ))}
      </div>

      <p style={{ fontSize: 12, color: '#888', margin: '8px 0' }}>
        {results.length}件
        {results.length > LIMIT ? `中 ${LIMIT}件を表示。検索で絞ってください。` : ''}
      </p>

      <div style={{ display: 'grid', gap: 6 }}>
        {shown.map((o) => (
          <Link key={o.id} data-testid="dict-item" to={`/study/${o.id}`}
            style={{ textDecoration: 'none', color: 'inherit', border: '1px solid #eee', borderRadius: 8, padding: '8px 10px' }}>
            <div style={{ fontSize: 12, color: '#888' }}>{o.eco}・{o.category}・{o.trunk.length}手</div>
            <div style={{ fontWeight: 'bold' }}>{o.name}</div>
            {o.nameJa && o.nameEn !== o.name && (
              <div style={{ fontSize: 12, color: '#888' }}>{o.nameEn}</div>
            )}
          </Link>
        ))}
        {shown.length === 0 && <p style={{ color: '#888' }}>該当なし</p>}
      </div>
    </div>
  )
}
```

- [ ] **Step 8: 通過を確認**

Run: `npx vitest run src/screens/DictionaryScreen.test.jsx`
Expected: PASS

- [ ] **Step 9: App.jsx に /dictionary ルートを追加**

`import` に `import DictionaryScreen from './screens/DictionaryScreen.jsx'` を足し、AppShell 配下に追加:

```jsx
          <Route path="/dictionary" element={<DictionaryScreen />} />
```

（`/` と `/study/:openingId` の間あたりに配置。他ルートは不変。）

- [ ] **Step 10: 全体テストとビルドを確認**

Run: `npx vitest run` then `npm run build`
Expected: 全テスト PASS、`dist/` 生成成功。

- [ ] **Step 11: コミット**

```bash
git add src/screens/DictionaryScreen.jsx src/screens/DictionaryScreen.test.jsx src/components/TabBar.jsx src/components/TabBar.test.jsx src/App.jsx src/styles.css
git commit -m "feat: add dictionary screen, tab, and route"
```

---

## Task 7: 学習盤に「もっと詳しく（外部）」リンク

**Files:**
- Modify: `src/screens/StudyBoard.jsx`, `src/screens/StudyBoard.test.jsx`（追記）

**Interfaces:**
- Consumes: `detailUrl`（`../data/detailUrl.js`）。
- Produces: `StudyBoard` シェルのヘッダ付近に「🔎 もっと詳しく（外部）」リンク（`data-testid="detail-link"`、`href={detailUrl(opening)}`、`target="_blank" rel="noopener noreferrer"`）。curated / dictionary いずれの opening でも表示。

- [ ] **Step 1: 失敗するテストを追記（StudyBoard.test.jsx）**

```jsx
import { detailUrl } from '../data/detailUrl.js'

it('shows an external detail link for the opening', () => {
  renderAt('/study/italian-game')
  const link = screen.getByTestId('detail-link')
  expect(link).toHaveAttribute('target', '_blank')
  expect(link.getAttribute('href')).toContain('google.com/search')
})
```

（`renderAt` は既存のヘルパを使用。無ければ既存テストの render パターンに合わせる。）

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/screens/StudyBoard.test.jsx`
Expected: FAIL（`detail-link` 無し）

- [ ] **Step 3: StudyBoard.jsx にリンクを追加**

`import { detailUrl } from '../data/detailUrl.js'` を追加し、`<h2>{opening.name}</h2>` の直後に:

```jsx
      <a
        data-testid="detail-link"
        href={detailUrl(opening)}
        target="_blank"
        rel="noopener noreferrer"
        style={{ fontSize: 13, color: '#1769c4' }}
      >
        🔎 もっと詳しく（外部）
      </a>
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/screens/StudyBoard.test.jsx`
Expected: PASS

- [ ] **Step 5: 全体テストを確認**

Run: `npx vitest run`
Expected: 全 PASS

- [ ] **Step 6: コミット**

```bash
git add src/screens/StudyBoard.jsx src/screens/StudyBoard.test.jsx
git commit -m "feat: add external detail link to study board"
```

---

## Self-Review 結果

**Spec coverage（Plan 3a §に対して）:**
- 2a.1 データパイプライン（TSV→dictionary.json、カテゴリ、nameJa）→ Task 1・2 ✅
- 2a.2 フラットなエントリ形 → Task 1・2 ✅
- 2a.3 OpeningStore 拡張（getOpeningById、searchDictionary、getCategories、normalizeDictionary）→ Task 3・4 ✅
- 2a.4 辞典画面（検索・カテゴリ・上限・遷移）＋タブ → Task 6 ✅
- 2a.5 外部リンク（detailUrl、refUrl 優先＋日本語検索フォールバック）→ Task 5・7 ✅
- テスト方針（ロジック単体＋画面結合）→ 全 Task ✅

**Placeholder scan:** プレースホルダなし。全ステップに実コード・実コマンド・期待結果。

**Type consistency:** 辞典エントリ形（`{id,eco,name,nameJa?,category,moves,refUrl?}`）は Task 1/2 生成と Task 3 正規化で一致。正規化辞典形（`name`=日本語優先、`nameEn`、`nameJa`、`trunk`、`refUrl`）は Task 3/4/6/7 で一致。`searchDictionary(query,category)`・`getCategories()`・`getOpeningById(id)`・`detailUrl(opening)` のシグネチャは参照箇所と一致。TabBar の `tab-dictionary` と App の `/dictionary` ルートは一致。

**割り切り（設計と整合、実装者向けメモ）:**
- 辞典の nameJa は「日本語ファミリー名＋英語のサブ名」（例: シシリアン・ディフェンス：Najdorf Variation）。全サブ名の日本語化はしない。
- refUrl は当面すべて未設定（ja-openings.js に refUrl 無し）→ detailUrl は日本語名での Google 検索にフォールバック。将来 refUrl を足せば直リンク化。
- 辞典項目の学習盤は「幹のみ・変化なし」。既存の GuideMode がそのまま動く（変化チップは幹のみ）。
