# Plan 3: 辞典・お気に入り・PWA 設計ドキュメント

- **日付**: 2026-07-07
- **ステータス**: 設計承認済み（実装計画待ち）
- **親設計**: `docs/superpowers/specs/2026-07-07-chess-opening-app-design.md`
- **前提**: Plan 1（基盤・ガイド学習）・Plan 2（クイズ・探索）完了。UX 改善もマージ済み。

## 1. 目的とスコープ

網羅的な**辞典**、**お気に入り**、**PWA/オフライン**を足し、アプリを日常使いできる形に仕上げる。

**成功基準**: 数百〜数千のオープニングを検索・カテゴリで辿って学習盤で学べ、お気に入りに登録して復習でき、**初回アクセス後はオフラインでも**（電車内など電波が弱い環境でも）学習・クイズができること。ホーム画面に追加してアプリのように起動できること。

Plan 3 は独立して動作する3つのサブ計画に分割し、順に実装する（各々が単独で動く成果物）:

- **Plan 3a — 辞典（Dictionary）**
- **Plan 3b — お気に入り（Favorites）**
- **Plan 3c — PWA / オフライン**

タブバーは最終的に **🏠 Home / 📖 辞典 / 🧩 クイズ / ⭐ お気に入り** の4つ。

### スコープ外（将来）

- クイズ成績・学習履歴の永続化（今回はお気に入りのみ保存）。
- 辞典の木構造化（系統ごとに幹＋変化へ束ねる）。今回は1件=1ライン。
- 全数千件の日本語名（主要系統のみ日本語）。
- クラウド同期・アカウント。

---

## Plan 3a — 辞典（Dictionary）

### 2a.1 データパイプライン（生成物を同梱）

- **取得**: Lichess `chess-openings` データセットの `a.tsv`〜`e.tsv`（列 `eco / name / pgn`、CC0 パブリックドメイン）をリポジトリに保存（`data-src/lichess-openings/*.tsv`）。取得はこのセッション中に実施（このマシンは SSL インスペクション環境のため、必要時は `NODE_OPTIONS=--use-system-ca`）。
- **変換**: `scripts/build-dictionary.mjs`（Node スクリプト）が TSV を読み、`src/data/dictionary.json` を生成。両方をコミット。**ビルド・実行時にネット不要**。
- 変換処理:
  - PGN（例 `1. e4 c5 2. Nf3`）を SAN 配列 `["e4","c5","Nf3"]` に。
  - 初手からカテゴリ判定: `1.e4系` / `1.d4系` / `1.c4系` / `1.Nf3系` / `その他`。
  - **日本語名マッピング表**（`scripts/ja-openings.js`、数十系統を手作り）で、英語名が既知系統に前方一致する場合 `nameJa` と任意 `refUrl`（日本語参照URL）を付与。
  - 一意 `id` を生成（`dict-<eco小文字>-<name のスラッグ>`、curated の id と衝突しないよう `dict-` 接頭辞）。

### 2a.2 辞典エントリの形（フラット・1件=1ライン）

```jsonc
{
  "id": "dict-b90-najdorf",
  "eco": "B90",
  "name": "Sicilian Defense: Najdorf Variation", // 英語（元データ）
  "nameJa": "シシリアン・ディフェンス：ナジドルフ",  // 主要系統のみ（無い場合あり）
  "category": "1.e4系",
  "moves": ["e4","c5","Nf3","d6","d4","cxd4","Nxd4","Nf6","Nc3","a6"],
  "refUrl": "https://ja.wikipedia.org/wiki/..."   // 任意（主要系統のみ）
}
```

- **木構造にはしない**（数千件の自動木化は複雑）。タップすると学習盤にこの手順を**幹**として読み込み（`variations:[]`）、ガイドモードでなぞれる。系統の木化は将来拡張。

### 2a.3 既存コードの再利用（OpeningStore 拡張）

- `OpeningStore` を拡張し、curated に加えて dictionary エントリも共通の正規化形へ（`source:'dictionary'`、`trunk=moves`、`variations:[]`、`nameJa`/`refUrl` を保持）。
- `getOpeningById(id)` は curated → dictionary の順に探索。学習盤ルート `/study/:openingId` がそのまま dictionary エントリにも使える（id は `dict-` 接頭辞で衝突回避）。
- 追加 API: `searchDictionary(query, category)` — 名前（英語/日本語）部分一致＋カテゴリ絞りで正規化エントリを返す（表示上限あり）。`getCategories()` — カテゴリ一覧。

### 2a.4 辞典画面（📖 辞典 タブ）

- 上部に**検索ボックス**（英語名／日本語名を部分一致、大文字小文字無視）＋**カテゴリ chips**（全 / 1.e4系 / 1.d4系 / …）。
- 結果リスト（表示は上限 N 件、超過時は「検索で絞ってください」と件数を表示）。各項目に ECO・名前（`nameJa` があれば優先、無ければ英語）・手数。
- 項目タップ → 学習盤 `/study/:id`（ガイドモードで手順再生）。

### 2a.5 外部リンク「もっと詳しく」

- 学習盤（curated / dictionary 共通）に「🔎 もっと詳しく（外部）」リンク。新しいタブ（`target="_blank" rel="noopener"`）で開く。
- **URL の決定**（純関数 `detailUrl(opening)`）:
  - `refUrl` があればそれ（主要系統の日本語ページ直リンク）。
  - 無ければ**日本語ウェブ検索**にフォールバック: `https://www.google.com/search?q=` ＋ `encodeURIComponent((nameJa || name) + ' チェス オープニング')`。
- 既知の良質な日本語チェス解説サイトがあれば `refUrl` をそこへ差し替え可能（当面は日本語版 Wikipedia＋検索）。

---

## Plan 3b — お気に入り（Favorites）

### 3b.1 UserData（localStorage）

- `src/data/UserData.js`（純ロジック）— キー `chess-app:favorites` にオープニングID配列を保存。
  - `getFavorites(): string[]`
  - `isFavorite(id): boolean`
  - `toggleFavorite(id): string[]`（更新後の配列を返す）
  - JSON 破損・未設定時は空配列で復帰。
- React から使う薄いフック `useFavorites()`（状態＋トグル）。localStorage 書き込みは即時。

### 3b.2 ⭐ 登録 UI

- 学習盤ヘッダ、辞典項目、Home カードに ⭐/☆ トグル。押下で `toggleFavorite` → 見た目即更新。

### 3b.3 ⭐ お気に入りタブ

- タブバーに ⭐ お気に入りを追加。登録済みを一覧（名前・カテゴリ）。各項目から学習盤へ。
- クイズ設定の出題範囲に「お気に入り」を追加（お気に入りの正規化オープニング集合を `buildQuizSession` に渡す）。お気に入りが空、または問題を作れない場合はその旨を表示。
- 空状態: 「学習盤やホームの ⭐ で登録できます」。

### 3b.4 テスト

- `UserData` は localStorage をモックして単体テスト（保存/読み出し/トグル/破損復帰）。
- ⭐ トグルとお気に入り一覧・クイズ範囲は結合テスト。

---

## Plan 3c — PWA / オフライン

### 3c.1 Service Worker / キャッシュ

- `vite-plugin-pwa`（Workbox）を導入（`registerType: 'autoUpdate'`）。
- 静的アセット（JS/CSS/HTML/アイコン）と `dictionary.json` を含むビルド成果物をプリキャッシュ → **初回アクセス後は完全オフライン動作**。
- 更新は次回起動時に自動反映。

### 3c.2 manifest / ホーム画面追加

- アプリ名「チェス オープリング学習」、短縮名「チェス定跡」、`display: standalone`、`orientation: portrait`、`theme_color` / `background_color`、アイコン（シンプルなチェス駒モチーフ PNG、192px / 512px、`maskable` 対応）をリポジトリに同梱。
- Android Chrome の「ホーム画面に追加」でアプリのように起動。

### 3c.3 検証

- `npm run build` で `dist/` に manifest（`manifest.webmanifest`）と service worker が出力されることを確認。
- ローカル `npm run preview` でオフライン（ネットワーク遮断）にしても主要画面（Home / 辞典 / 学習盤 / クイズ / お気に入り）が開くことを確認。

---

## 4. コンポーネント/データフロー要約

- **build-dictionary.mjs**（ビルド前スクリプト）→ `dictionary.json`（同梱）。
- **OpeningStore**（拡張）— curated + dictionary を正規化提供。検索・カテゴリ・取得。
- **DictionaryScreen** — 検索/絞り込み → OpeningStore → 学習盤へ遷移。
- **UserData** / **useFavorites** — お気に入りの永続化。
- **FavoritesScreen** — 一覧＋クイズ範囲連携。
- **detailUrl**（純関数）— 外部リンク先の決定。
- **vite-plugin-pwa** — オフライン/manifest。

## 5. エラー処理

- 辞典検索が0件 → 「該当なし」を表示。表示上限超過 → 件数と「絞ってください」を表示。
- 未知 id → 既存どおり「オープニングが見つかりません」。
- localStorage 例外/破損 → 空で復帰し継続。
- オフライン時に未キャッシュのリソース → 主要画面は全てプリキャッシュ対象なので発生しない設計。

## 6. テスト方針（TDD 継続）

- ロジック（Vitest 単体）: `build-dictionary` の変換（PGN→SAN、カテゴリ判定、nameJa 付与）、`OpeningStore.searchDictionary`、`UserData`、`detailUrl`。
- 画面（testing-library 結合）: 辞典の検索/絞り込み/遷移、⭐ トグル、お気に入り一覧とクイズ範囲、タブバーに辞典/お気に入り追加。
- PWA: ビルド出力に manifest/SW が含まれることを確認（生成物ベースの軽い検証）。
