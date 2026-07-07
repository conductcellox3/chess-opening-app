# Plan 2: クイズ・探索モード 設計ドキュメント

- **日付**: 2026-07-07
- **ステータス**: 設計承認済み（実装計画待ち）
- **親設計**: `docs/superpowers/specs/2026-07-07-chess-opening-app-design.md`
- **前提**: Plan 1 完了（ChessEngine / openingModel / OpeningStore / BoardView / StudyBoard ガイドモード / Home / ルーティング）

## 1. 目的とスコープ

Plan 1 で「盤で手順をなぞって学ぶ」土台ができた。Plan 2 では**理解を確認・定着させる**ための機能を足す:

- 学習盤に **一手クイズモード**と**探索モード**を追加（ガイドと合わせて3モード）。
- 横断的な **クイズタブ**（次の一手・オープニング名当て・手順並べ替え、白番黒番両対応）。
- それらを束ねる **下部タブバー（Home / クイズ）** を導入。

**成功基準**: 学んだ定跡を、盤上で次の一手を当てる／名前を当てる／手順を並べ替えるクイズで確認でき、探索モードで自由に駒を動かすと一致する定跡名がリアルタイムに分かること。

### スコープ外（後続 Plan 3）

- 辞典画面・Lichess データセット取込・お気に入り・成績の永続化・PWA/オフライン。
- クイズの出題範囲は Plan 2 では **curated のみ**（お気に入り範囲は Plan 3 で追加）。
- 成績はセッション内のみ表示し、端末保存しない（永続化は Plan 3）。

## 2. コンポーネント構成（責務分離）

すべて Plan 1 の方針を踏襲：ロジックは純関数として UI から分離し Vitest で TDD。

- **AppShell（新, UI）** — 下部タブバー（🏠 Home / 🧩 クイズ）を持つ共通レイアウト。既存ルートを内側に配置。スマホ縦向き、タブは大きめタップ領域（[[ui-mobile-onehand-preferences]] の方針）。
- **MatchEngine（新, ロジック）** — 指した SAN 手順を curated 全体と前方一致で照合し、一致する定跡名一覧と「定跡外か」を返す。探索モードと名前当てクイズが利用。
- **QuizEngine（新, ロジック）** — 出題生成（次の一手・名前当て・並べ替え）と採点。curated から問題を作る。学習盤の一手クイズとクイズタブが共用。
- **BoardView（変更, UI）** — ドラッグ操作を受け付ける `interactive` / `onMove(from,to)` を追加。表示専用の従来使用も維持（後方互換）。
- **ChessEngine（小追加, ロジック）** — `moveToSan(fen, from, to)` を追加（ドラッグ回答を SAN に変換）。
- **StudyBoard（変更, UI）** — モード切替タブ（📖 ガイド / ✍️ 一手クイズ / 🔍 探索）を追加。
- **QuizScreen（新, UI）** — クイズタブ本体。種類＋範囲の設定 → 出題ループ → 結果画面。
- **NextMoveQuiz / NameQuiz / ReorderQuiz（新, UI）** — QuizEngine が生成した1問を表示・採点する出題UI。学習盤の一手クイズは NextMoveQuiz を再利用。

## 3. ナビゲーション

```
┌───────────────────────────┐
│        画面エリア           │
│  (Home / 学習盤 / クイズ)   │
├───────────────────────────┤
│    🏠 Home      🧩 クイズ    │  ← 下部タブバー（AppShell）
└───────────────────────────┘
```

ルート:
- `/` → Home（Homeタブ）
- `/study/:openingId` → 学習盤（Homeタブ配下、タブは Home ハイライト）
- `/quiz` → クイズ設定（クイズタブ）
- `/quiz/play` → 出題中（クイズタブ）

## 4. クイズの中身（QuizEngine）

curated から問題を生成し採点する。共通の問題型:

```jsonc
// Question
{
  "type": "next-move" | "name" | "reorder",
  "openingId": "italian-game",
  "variationId": "giuoco-piano",   // or null（幹）
  "prompt": "…",                    // 日本語の問題文
  "payload": { /* 種類別（下記） */ }
}
```

### 4.1 次の一手（next-move）

ある定跡の途中局面を提示し、**盤の駒をドラッグ**して次の一手を指す。

- payload: `{ fen, answerFrom, answerTo, answerSan, sideToMove }`
- 盤は手番側（`sideToMove`）を手前に自動反転。
- 判定: ドラッグの `from,to` を `ChessEngine.moveToSan(fen, from, to)` で SAN 化し、`answerSan` と一致で○。
- 非合法手 → 駒を戻し無反応（ペナルティなし）。合法だが不正解 → ✕表示＋正解手（answerFrom→answerTo）ハイライト。
- **白番・黒番の両方**を出題対象にする（白の手番の局面／黒の手番の局面どちらも生成）。

### 4.2 オープニング名当て（name）

定跡の手順を盤で見せ、**4択の名前ボタン**から選ぶ。

- payload: `{ moves, choices: [name×4], answerIndex }`
- 誤答の選択肢は他の curated オープニング名からランダムに3つ選ぶ（重複なし）。
- 選択後に正誤を表示し、正解名をハイライト。

### 4.3 手順の並べ替え（reorder）

その定跡の手が**シャッフルされてチップで提示**され、**正しい順に1手ずつタップ**する。

- payload: `{ orderedSans: [...], shuffledSans: [...] }`
- タップごとに盤が1手進む。正しい手なら次へ、間違った手はチップを弾いて盤は進めない（軽いフィードバック）。
- 全手を正順に置けたら○。

### 4.4 セッションと採点（クイズタブ）

1. 設定画面で **種類**（次の一手／名前当て／並べ替え）と **範囲**（全オープニング or カテゴリ）を選ぶ。
2. QuizEngine が重複しないよう **N問（既定8問）** 生成。作れる問題が N 未満なら作れる分だけ出題し、その旨を表示（無音で減らさない）。
3. 1問ずつ出題 → 正誤を集計。
4. 結果画面で「正解数 / N・正答率」と、間違えた問題の復習導線（該当の学習盤 `/study/:id` へ）を表示。

### 4.5 学習盤の一手クイズモード

同じ QuizEngine を使い、**いま開いている1オープニング（＋選択バリエーション）だけ**を範囲に next-move 問題を出す。NextMoveQuiz コンポーネントを再利用。

## 5. 探索モードと MatchEngine

- **MatchEngine.matchLine(sanMoves)** → curated 全体を走査し、`sanMoves` が幹/バリエーションの手順に**前方一致**するものの `{ openingId, variationId, name, exact }` 一覧を返す。`exact` はその定跡の最終手まで一致したか。
- **探索モード**: `BoardView` を `interactive` で表示。指すたびに現手順を `matchLine` に渡し、一致する定跡名を常時表示。一致ゼロなら「定跡から外れました（該当なし）」と穏やかに表示。「戻る」「最初から」で手順をやり直せる。
- **名前当てクイズ**も同じ MatchEngine の照合概念を土台にできる（出題側は QuizEngine が担当）。

## 6. BoardView の拡張（後方互換）

- 新 props: `interactive`（既定 false）、`onMove(from, to)`（ドラッグで手が置かれたとき呼ぶ）。
- react-chessboard の `onPieceDrop` を薄くラップして `onMove` を呼ぶだけ。**合法性判定や正誤は呼び出し側の責務**（BoardView は表示に留める）。
- ガイドモードは `interactive` を渡さない → 従来通り非ドラッグ。

## 7. ChessEngine の追加

- **moveToSan(fen, from, to)** → 指定局面で `from→to` の手を SAN 文字列で返す（非合法なら null）。成りは Plan 2 の範囲では稀なためクイーン固定（UI 簡素化 / YAGNI）。
- Plan 1 の `buildLine` / `isLegalSan` / `START_FEN` は変更しない。

## 8. エラー処理・エッジケース

- 次の一手クイズ：非合法ドラッグ → 駒を戻し無反応。合法だが不正解 → ✕＋正解ハイライト。
- 並べ替え：誤タップ → その手を弾き盤は進めない。
- クイズ範囲に十分な問題が作れない → 作れる分だけ出題し明示。
- 探索モード：定跡外 → エラーにせず穏やかに表示。
- 未知の openingId 等は Plan 1 同様に「見つかりません」表示。

## 9. テスト方針（TDD）

- **ロジック（Vitest 単体）**: `MatchEngine.matchLine`（前方一致・exact 判定・一致ゼロ）、`QuizEngine`（4択の誤答生成・シャッフルの正当性・採点・白番黒番の局面生成・問題数不足時の挙動）、`ChessEngine.moveToSan`（合法/非合法・SAN 一致）。
- **画面（testing-library 結合）**: NextMoveQuiz/NameQuiz/ReorderQuiz の正誤分岐、QuizScreen のスコア集計と結果、StudyBoard 3モード切替、タブバー遷移。ドラッグは `onMove` を直接呼ぶ形でテスト（実際のドラッグはしない）。

## 10. スコープ外（再掲・将来）

- 辞典 / Lichess データセット / お気に入り / 成績永続化 / PWA・オフライン → Plan 3。
- 成り先の選択 UI、AI/エンジン解析、オンライン対戦 → 対象外。
