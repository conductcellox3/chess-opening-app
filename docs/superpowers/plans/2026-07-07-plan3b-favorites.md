# Plan 3b: お気に入り（Favorites） Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** オープニングを ⭐ で登録/解除して端末に保存し、⭐ お気に入りタブから一覧・学習でき、クイズの出題範囲に「お気に入り」を追加する。

**Architecture:** `UserData`（localStorage の純ロジック）でお気に入りID配列を永続化。再利用可能な `FavoriteButton` を学習盤・Home・辞典項目に置く（リンク内でもナビゲーションを止めてトグル）。`FavoritesScreen` が一覧、`TabBar` に ⭐ タブ、`QuizScreen` に「お気に入り」範囲を追加。ロジックは Vitest、画面は testing-library。

**Tech Stack:** React 18 / Vite 5 / react-router-dom 6 / Vitest 2 / @testing-library/react。JavaScript（JSX、TS 不使用）。npm。jsdom の localStorage を利用。

## Global Constraints

- 言語は JavaScript（`.js` / `.jsx`）。TypeScript は使わない。依存追加なし。`npm install` 済み。
- テストは `npx vitest run <file>` を**フォアグラウンド**で。UI 文言は日本語。スマホ縦向き。
- localStorage キーは `chess-app:favorites`。JSON 破損・未設定・例外時は空配列で復帰。
- お気に入り ID は curated / dictionary いずれの正規化オープニング ID でもよい（`getOpeningById` が両対応）。
- Git 識別子はインライン: `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -m "..."`。`--no-verify` 禁止。

### 既存インターフェース（変更しないもの / 拡張対象）

- `src/data/OpeningStore.js`: `loadOpenings()`、`getOpeningById(id)`、`getFeaturedOpenings()`、`searchDictionary`、`getCategories`。
- `src/components/TabBar.jsx`: 🏠 Home / 📖 辞典 / 🧩 クイズ。**本計画で ⭐ お気に入りを追加**。
- `src/App.jsx`: AppShell 配下に `/`、`/dictionary`、`/study/:openingId`、`/quiz`、`/quiz/play`。**本計画で `/favorites` を追加**。
- `src/screens/Home.jsx`: 各 curated を `Link`（`/study/:id`）のカードで表示。**⭐ を追加**。
- `src/screens/DictionaryScreen.jsx`: 各項目を `Link`（`data-testid="dict-item"`）。**⭐ を追加**。
- `src/screens/StudyBoard.jsx`: シェル。`<h2>{opening.name}</h2>` と `detail-link` あり。**⭐ を追加**。
- `src/screens/QuizScreen.jsx`: setup フェーズに範囲 chips（`range-all`, `range-<category>`）、`start()` で `range==='all'?openings:openings.filter(cat)`。**「お気に入り」範囲を追加**。
- 正規化オープニング形: `{id, name, eco, category, summary, source, trunk:[], comments:{}, variations:[], ...}`。

### スコープ外（後続 Plan 3c）

- PWA/オフライン。クイズ成績・履歴の保存（お気に入りのみ）。

---

## File Structure

- `src/data/UserData.js`（新）＋ `src/data/UserData.test.js` — localStorage 永続化。
- `src/components/FavoriteButton.jsx`（新）＋ `src/components/FavoriteButton.test.jsx` — 再利用可能な ⭐ トグル。
- `src/screens/FavoritesScreen.jsx`（新）＋ `src/screens/FavoritesScreen.test.jsx` — 一覧。
- `src/components/TabBar.jsx`（変更）＋ test 追記。`src/App.jsx`（変更）。
- `src/screens/StudyBoard.jsx` / `src/screens/Home.jsx` / `src/screens/DictionaryScreen.jsx`（各 ⭐ 追加）＋ 各 test 追記。
- `src/screens/QuizScreen.jsx`（変更: お気に入り範囲）＋ test 追記。
- `src/styles.css`（必要なら追記）。

---

## Task 1: UserData（localStorage 永続化）

**Files:**
- Create: `src/data/UserData.js`, `src/data/UserData.test.js`

**Interfaces:**
- Produces:
  - `getFavorites(): string[]` — 保存済みID配列（未設定/破損時は `[]`）。
  - `isFavorite(id: string): boolean`
  - `toggleFavorite(id: string): string[]` — 登録/解除を切り替え、更新後の配列を返し即保存。

- [ ] **Step 1: 失敗するテストを書く（UserData.test.js）**

```js
import { describe, it, expect, beforeEach } from 'vitest'
import { getFavorites, isFavorite, toggleFavorite } from './UserData.js'

beforeEach(() => localStorage.clear())

describe('UserData favorites', () => {
  it('starts empty', () => {
    expect(getFavorites()).toEqual([])
    expect(isFavorite('italian-game')).toBe(false)
  })
  it('toggles a favorite on and off, persisting', () => {
    expect(toggleFavorite('italian-game')).toEqual(['italian-game'])
    expect(isFavorite('italian-game')).toBe(true)
    expect(getFavorites()).toEqual(['italian-game'])
    expect(toggleFavorite('italian-game')).toEqual([])
    expect(isFavorite('italian-game')).toBe(false)
  })
  it('keeps multiple favorites', () => {
    toggleFavorite('a')
    toggleFavorite('b')
    expect(getFavorites()).toEqual(['a', 'b'])
  })
  it('recovers from corrupted storage', () => {
    localStorage.setItem('chess-app:favorites', '{not json')
    expect(getFavorites()).toEqual([])
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/data/UserData.test.js`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装（UserData.js）**

```js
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
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/data/UserData.test.js`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/data/UserData.js src/data/UserData.test.js
git commit -m "feat: add UserData favorites persistence"
```

---

## Task 2: FavoriteButton（再利用可能な ⭐ トグル）

**Files:**
- Create: `src/components/FavoriteButton.jsx`, `src/components/FavoriteButton.test.jsx`

**Interfaces:**
- Consumes: `isFavorite`, `toggleFavorite`（UserData）。
- Produces: `FavoriteButton({ id, onToggle })` — `data-testid="fav-btn"` のボタン。現在状態で ⭐（登録済み）/☆（未登録）を表示、`aria-pressed` を反映。クリックで `toggleFavorite(id)` → 表示更新 →（あれば）`onToggle(nextFavs)` 呼び出し。**クリックは `preventDefault`＋`stopPropagation`**（Link 内に置いても遷移させない）。

- [ ] **Step 1: 失敗するテストを書く（FavoriteButton.test.jsx）**

```jsx
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FavoriteButton from './FavoriteButton.jsx'

beforeEach(() => localStorage.clear())

describe('FavoriteButton', () => {
  it('toggles favorite state and calls onToggle', () => {
    const onToggle = vi.fn()
    render(<FavoriteButton id="italian-game" onToggle={onToggle} />)
    const btn = screen.getByTestId('fav-btn')
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
    expect(onToggle).toHaveBeenCalledWith(['italian-game'])
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'false')
  })
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/components/FavoriteButton.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 3: 実装（FavoriteButton.jsx）**

```jsx
import { useState } from 'react'
import { isFavorite, toggleFavorite } from '../data/UserData.js'

/**
 * オープニングのお気に入りトグル。Link 内でも遷移させない。
 * @param {{id:string, onToggle?:(favs:string[])=>void}} props
 */
export default function FavoriteButton({ id, onToggle }) {
  const [fav, setFav] = useState(() => isFavorite(id))

  function handleClick(e) {
    e.preventDefault()
    e.stopPropagation()
    const next = toggleFavorite(id)
    setFav(next.includes(id))
    if (onToggle) onToggle(next)
  }

  return (
    <button
      data-testid="fav-btn"
      onClick={handleClick}
      aria-pressed={fav}
      aria-label={fav ? 'お気に入り解除' : 'お気に入り登録'}
      style={{ border: 'none', background: 'none', fontSize: 22, lineHeight: 1, padding: 4, cursor: 'pointer' }}
    >
      {fav ? '⭐' : '☆'}
    </button>
  )
}
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/components/FavoriteButton.test.jsx`
Expected: PASS

- [ ] **Step 5: コミット**

```bash
git add src/components/FavoriteButton.jsx src/components/FavoriteButton.test.jsx
git commit -m "feat: add reusable FavoriteButton"
```

---

## Task 3: ⭐ を学習盤・Home・辞典に配置

**Files:**
- Modify: `src/screens/StudyBoard.jsx`, `src/screens/Home.jsx`, `src/screens/DictionaryScreen.jsx`
- Modify tests: `src/screens/StudyBoard.test.jsx`（追記）

**Interfaces:**
- Consumes: `FavoriteButton`。
- Produces: 3画面に ⭐ を表示（学習盤ヘッダ、Home カード、辞典項目）。学習盤はヘッダに `FavoriteButton id={opening.id}`。Home/辞典はカード/項目内に配置（Link 内なので FavoriteButton の preventDefault が効く）。

- [ ] **Step 1: 失敗するテストを追記（StudyBoard.test.jsx）**

```jsx
it('shows a favorite toggle for the opening', () => {
  renderAt('/study/italian-game')
  expect(screen.getByTestId('fav-btn')).toBeInTheDocument()
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/screens/StudyBoard.test.jsx`
Expected: FAIL（`fav-btn` 無し）

- [ ] **Step 3: StudyBoard にヘッダの ⭐ を追加**

`import FavoriteButton from '../components/FavoriteButton.jsx'` を追加。`<h2>{opening.name}</h2>` を横並びに包んで ⭐ を隣に置く:

```jsx
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <h2 style={{ margin: '4px 0' }}>{opening.name}</h2>
        <FavoriteButton id={opening.id} />
      </div>
```

（既存の `<h2>{opening.name}</h2>` 行をこの div に置き換える。`detail-link` 等その他は不変。）

- [ ] **Step 4: StudyBoard テストを実行して通ることを確認**

Run: `npx vitest run src/screens/StudyBoard.test.jsx`
Expected: PASS

- [ ] **Step 5: Home カードに ⭐ を追加**

`import FavoriteButton from '../components/FavoriteButton.jsx'` を追加。カードの `<div style={{ fontWeight: 'bold' }}>{o.name}</div>` を名前と ⭐ の横並びに:

```jsx
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 'bold' }}>{o.name}</div>
                <FavoriteButton id={o.id} />
              </div>
```

- [ ] **Step 6: 辞典項目に ⭐ を追加**

`src/screens/DictionaryScreen.jsx` に `import FavoriteButton from '../components/FavoriteButton.jsx'` を追加。各 `dict-item` の Link 内、ECO 行と名前の並びに ⭐ を添える。名前の div を横並びに:

```jsx
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <div style={{ fontWeight: 'bold' }}>{o.name}</div>
              <FavoriteButton id={o.id} />
            </div>
```

（既存の `<div style={{ fontWeight: 'bold' }}>{o.name}</div>` をこの div に置き換える。）

- [ ] **Step 7: 全体テストとビルドを確認**

Run: `npx vitest run` then `npm run build`
Expected: 全テスト PASS、`dist/` 生成成功。

- [ ] **Step 8: コミット**

```bash
git add src/screens/StudyBoard.jsx src/screens/StudyBoard.test.jsx src/screens/Home.jsx src/screens/DictionaryScreen.jsx
git commit -m "feat: add favorite toggles to study, home, and dictionary"
```

---

## Task 4: お気に入りタブ ＋ FavoritesScreen ＋ ルート

**Files:**
- Create: `src/screens/FavoritesScreen.jsx`, `src/screens/FavoritesScreen.test.jsx`
- Modify: `src/components/TabBar.jsx`, `src/components/TabBar.test.jsx`, `src/App.jsx`

**Interfaces:**
- Consumes: `getFavorites`（UserData）、`getOpeningById`（OpeningStore）、`FavoriteButton`、`Link`。
- Produces:
  - `FavoritesScreen` — `getFavorites()` を `getOpeningById` で正規化オープニングに解決して一覧（`data-testid="fav-item"` の Link で `/study/:id`）。各項目に ⭐（解除で一覧から即消える）。空なら「学習盤やホームの ⭐ で登録できます」。
  - `TabBar`（更新）— ⭐ お気に入り（`tab-favorites`, `/favorites`）を末尾に追加。`/favorites` で `aria-current`。
  - `App`（更新）— `/favorites` → `FavoritesScreen`。

- [ ] **Step 1: TabBar の失敗テストを追記（TabBar.test.jsx）**

```js
it('links to favorites and marks it active on /favorites', () => {
  render(<MemoryRouter initialEntries={['/favorites']}><TabBar /></MemoryRouter>)
  expect(screen.getByTestId('tab-favorites')).toHaveAttribute('href', '/favorites')
  expect(screen.getByTestId('tab-favorites')).toHaveAttribute('aria-current', 'page')
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/components/TabBar.test.jsx`
Expected: FAIL（`tab-favorites` 無し）

- [ ] **Step 3: TabBar に ⭐ タブを追加**

`quiz` の Link の後ろ（`</nav>` の前）に追加し、`favActive` を計算:

```jsx
  const favActive = pathname.startsWith('/favorites')
```

```jsx
      <Link data-testid="tab-favorites" to="/favorites" aria-current={favActive ? 'page' : undefined}>
        ⭐<span>お気に入り</span>
      </Link>
```

- [ ] **Step 4: TabBar テストを実行して通ることを確認**

Run: `npx vitest run src/components/TabBar.test.jsx`
Expected: PASS

- [ ] **Step 5: FavoritesScreen の失敗テストを書く（FavoritesScreen.test.jsx）**

```jsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { toggleFavorite } from '../data/UserData.js'
import FavoritesScreen from './FavoritesScreen.jsx'

beforeEach(() => localStorage.clear())

function renderScreen() {
  return render(<MemoryRouter><FavoritesScreen /></MemoryRouter>)
}

describe('FavoritesScreen', () => {
  it('shows an empty message when there are no favorites', () => {
    renderScreen()
    expect(screen.getByText(/⭐ で登録/)).toBeInTheDocument()
  })
  it('lists favorited openings and links to study', () => {
    toggleFavorite('italian-game')
    renderScreen()
    const item = screen.getByTestId('fav-item')
    expect(item).toHaveAttribute('href', '/study/italian-game')
    expect(item.textContent).toContain('イタリアン・ゲーム')
  })
  it('removes an item when unfavorited', () => {
    toggleFavorite('italian-game')
    renderScreen()
    fireEvent.click(screen.getByTestId('fav-btn'))
    expect(screen.queryByTestId('fav-item')).toBeNull()
  })
})
```

- [ ] **Step 6: 失敗を確認**

Run: `npx vitest run src/screens/FavoritesScreen.test.jsx`
Expected: FAIL（未定義）

- [ ] **Step 7: FavoritesScreen を実装**

```jsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getFavorites } from '../data/UserData.js'
import { getOpeningById } from '../data/OpeningStore.js'
import FavoriteButton from '../components/FavoriteButton.jsx'

export default function FavoritesScreen() {
  const [favIds, setFavIds] = useState(() => getFavorites())
  const openings = favIds.map((id) => getOpeningById(id)).filter(Boolean)

  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ fontSize: 20 }}>⭐ お気に入り</h1>
      {openings.length === 0 ? (
        <p style={{ color: '#888' }}>学習盤やホームの ⭐ で登録できます。</p>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {openings.map((o) => (
            <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #eee', borderRadius: 8, padding: '8px 10px' }}>
              <Link data-testid="fav-item" to={`/study/${o.id}`} style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}>
                <div style={{ fontWeight: 'bold' }}>{o.name}</div>
                <div style={{ fontSize: 12, color: '#888' }}>{o.eco}・{o.category}</div>
              </Link>
              <FavoriteButton id={o.id} onToggle={(next) => setFavIds(next)} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 8: 通過を確認**

Run: `npx vitest run src/screens/FavoritesScreen.test.jsx`
Expected: PASS

- [ ] **Step 9: App.jsx に /favorites ルートを追加**

`import FavoritesScreen from './screens/FavoritesScreen.jsx'` を足し、AppShell 配下に追加:

```jsx
          <Route path="/favorites" element={<FavoritesScreen />} />
```

- [ ] **Step 10: 全体テストとビルドを確認**

Run: `npx vitest run` then `npm run build`
Expected: 全テスト PASS、`dist/` 生成成功。

- [ ] **Step 11: コミット**

```bash
git add src/screens/FavoritesScreen.jsx src/screens/FavoritesScreen.test.jsx src/components/TabBar.jsx src/components/TabBar.test.jsx src/App.jsx
git commit -m "feat: add favorites screen, tab, and route"
```

---

## Task 5: クイズの出題範囲に「お気に入り」を追加

**Files:**
- Modify: `src/screens/QuizScreen.jsx`, `src/screens/QuizScreen.test.jsx`（追記）

**Interfaces:**
- Consumes: `getFavorites`（UserData）、`getOpeningById`（OpeningStore）。
- Produces: setup フェーズの範囲 chips に「お気に入り」（`data-testid="range-favorites"`）を追加。`start()` で `range==='favorites'` のとき、お気に入りを正規化オープニングに解決して `buildQuizSession` に渡す。お気に入りが空／問題が作れないときは既存の「この範囲では問題を作れません」経路で扱う。

- [ ] **Step 1: 失敗するテストを追記（QuizScreen.test.jsx）**

既存ファイルは `NextMoveQuiz` をモックしている。次を追記:

```jsx
import { toggleFavorite } from '../data/UserData.js'

it('runs a favorites-range next-move session', () => {
  localStorage.clear()
  toggleFavorite('italian-game')
  renderScreen()
  fireEvent.click(screen.getByTestId('type-next-move'))
  fireEvent.click(screen.getByTestId('range-favorites'))
  fireEvent.click(screen.getByTestId('start'))
  fireEvent.click(screen.getByTestId('finish'))
  expect(screen.getByTestId('score').textContent).toMatch(/100\s*%/)
})
```

- [ ] **Step 2: 失敗を確認**

Run: `npx vitest run src/screens/QuizScreen.test.jsx`
Expected: FAIL（`range-favorites` 無し）

- [ ] **Step 3: QuizScreen にお気に入り範囲を追加**

import に追加:

```jsx
import { getFavorites } from '../data/UserData.js'
import { getOpeningById } from '../data/OpeningStore.js'
```

`start()` の範囲解決を差し替え:

```jsx
  function start() {
    let inRange
    if (range === 'favorites') {
      inRange = getFavorites().map((id) => getOpeningById(id)).filter(Boolean)
    } else if (range === 'all') {
      inRange = openings
    } else {
      inRange = openings.filter((o) => o.category === range)
    }
    const qs = buildQuizSession({ type, openings: inRange, count: 8 })
    setQuestions(qs)
    setPhase('play')
  }
```

setup フェーズの範囲 chips（`range-all` の隣）に追加:

```jsx
        <button data-testid="range-favorites" onClick={() => setRange('favorites')} aria-pressed={range === 'favorites'}>お気に入り</button>
```

- [ ] **Step 4: 通過を確認**

Run: `npx vitest run src/screens/QuizScreen.test.jsx`
Expected: PASS

- [ ] **Step 5: 全体テストとビルドを確認**

Run: `npx vitest run` then `npm run build`
Expected: 全テスト PASS、`dist/` 生成成功。

- [ ] **Step 6: コミット**

```bash
git add src/screens/QuizScreen.jsx src/screens/QuizScreen.test.jsx
git commit -m "feat: add favorites range to quiz"
```

---

## Self-Review 結果

**Spec coverage（Plan 3b §に対して）:**
- 3b.1 UserData（getFavorites/isFavorite/toggleFavorite、破損復帰）→ Task 1 ✅
- 3b.2 ⭐ 登録 UI（学習盤・辞典・Home）→ Task 2・3 ✅
- 3b.3 ⭐ タブ＋一覧＋クイズ範囲 → Task 4・5 ✅
- 3b.4 テスト（UserData 単体＋トグル/一覧/範囲の結合）→ 全 Task ✅

**Placeholder scan:** プレースホルダなし。全ステップに実コード・実コマンド・期待結果。

**Type consistency:** `getFavorites()/isFavorite(id)/toggleFavorite(id)` は Task 1 定義と Task 2/4/5 参照で一致。`FavoriteButton({id,onToggle})` は Task 2 定義と Task 3/4 使用で一致。`getOpeningById(id)`（curated/dict 両対応）は Task 4/5 で使用。TabBar `tab-favorites` と App `/favorites` ルートは一致。QuizScreen の `range-favorites` と `start()` の分岐は一致。

**割り切り（実装者向けメモ）:**
- `FavoriteButton` は各インスタンスがローカル状態を持つ。同一 opening の ⭐ が同時に2箇所表示される稀なケースでは、一方の変更が他方へ即時同期しない（再描画で解消）。Plan 3b では許容。
- お気に入りは curated / dictionary いずれの ID でも可。辞典項目を ⭐ 登録して一覧・クイズに使える。
