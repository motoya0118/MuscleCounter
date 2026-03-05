# MuscleCounter

MuscleCounter は、カメラ映像から筋トレ回数をカウントし、目標達成時に祝福演出を出すモバイル優先の Web PoC です。

## スコープ
- 種目: `push-up`（腕立て伏せ）、`squat`（スクワット）
- 対象端末: スマホ / タブレット（PC はスコープ外）
- 対応ブラウザ: 最新版 Chrome / Safari
- 姿勢推定: MoveNet SinglePose
- 配信想定: Cloudflare Pages（静的ホスティング）

## 実装済み機能
- ルーティング:
  - `/` 種目選択
  - `/push-up` 腕立てページ
  - `/squat` スクワットページ
- 目標回数入力のバリデーション（`1-999` の整数のみ）
- カメラ許可フロー（拒否時のエラーメッセージ表示）
- MoveNet のリアルタイム推論ループ（`requestAnimationFrame`）
- 開始ゲート（正面姿勢確認）:
  - 必須キーポイント `score >= 0.2`
  - 正面判定補助: `abs(leftShoulder.y - rightShoulder.y) / shoulderWidth <= 0.20`
  - 条件を 1 秒継続したら集計開始
- 回数カウント FSM（`up -> down -> up`）
- 片側キーポイントのみでもカウント継続（片側可）
- 目標初回到達時のみ祝福演出（アニメーション + 音）
- 目標達成後もカウント継続

## 技術スタック
- React 19 + TypeScript
- Vite
- React Router
- TensorFlow.js + `@tensorflow-models/pose-detection`（MoveNet）

## ディレクトリ構成
```text
.
├── src
│   ├── App.tsx
│   ├── main.tsx
│   ├── config
│   │   └── exerciseConfig.ts
│   ├── components
│   │   └── Celebration.tsx
│   ├── lib
│   │   ├── angle.ts
│   │   ├── camera.ts
│   │   ├── movenet.ts
│   │   ├── readiness.ts
│   │   └── repCounter.ts
│   ├── pages
│   │   ├── ExercisePage.tsx
│   │   └── HomePage.tsx
│   └── types
│       └── exercise.ts
├── _dockments
│   ├── 仕様書.md
│   ├── task.md
│   ├── 受け入れテスト結果_2026-03-05.md
│   └── push-up-counter/（参考実装。現行実装対象外）
└── package.json
```

## ローカル実行
前提:
- Node.js（18 以上推奨）

依存インストール:
```bash
npm install
```

開発サーバ起動:
```bash
npm run dev
```

アクセス:
- `http://localhost:3000`

## スクリプト
- `npm run dev`: Vite 開発サーバ起動
- `npm run lint`: TypeScript 型チェック（`tsc --noEmit`）
- `npm run build`: 本番ビルド（`dist/` 出力）
- `npm run preview`: ビルド成果物のローカル確認

## 使い方
1. `/` を開く
2. 種目（腕立て / スクワット）を選ぶ
3. 目標回数（`1-999`）を入力
4. カメラを許可
5. 正面姿勢を 1 秒維持
6. 自動で集計開始
7. 初回目標到達時に祝福演出
8. その後もカウント継続

## 受け入れテスト証跡
- タスク進捗: `_dockments/task.md`
- テスト結果: `_dockments/受け入れテスト結果_2026-03-05.md`

## Cloudflare Pages デプロイ想定
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: リポジトリルート

## 既知の制約
- 複数人検知はスコープ外
- エラーハンドリング対象はカメラ拒否のみ
- 永続化（ローカル/サーバ保存）は未実装
- オフライン対応はスコープ外

## ライセンス
- `LICENSE` を参照（Apache License 2.0）
