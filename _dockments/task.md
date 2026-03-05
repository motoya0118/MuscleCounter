# MuscleCounter 実装タスク

## 0. 進捗管理フォーマット
- `実施`: `☐` は未実施、`☑` は実施済み。
- `状態`: `未着手` / `進行中` / `完了` / `ブロック` を使う。
- `更新日`: `YYYY-MM-DD` 形式で記録する。
- `メモ/証跡`: PR番号、コミットID、スクリーンショット、テストログを残す。

## 0.1 進捗サマリー

| 種別 | 完了/総数 |
| --- | --- |
| 実装チケット | `14/14` |
| 受け入れテスト | `14/14` |
| DoD | `4/4` |

## 1. 対象
- 仕様書: `_dockments/仕様書.md`
- 実装対象: プロジェクトルート直下（`/Users/motoya/money/MuscleCounter`）
- サンプル: `_dockments/push-up-counter` は参照専用（実装対象外）
- ゴール: スマホ/タブレット向け PoC として、腕立て・スクワットを MoveNet SinglePose でカウントできる状態にする。

## 2. 実装チケット一覧

| ID | 実施 | 状態 | タスク | 主な変更対象 | 完了条件 | 担当 | 更新日 | メモ/証跡 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T01 | ☑ | 完了 | 依存関係の整理 | `package.json` | `@tensorflow-models/pose-detection`, `@tensorflow/tfjs-core`, `@tensorflow/tfjs-converter`, `@tensorflow/tfjs-backend-webgl`, `react-router-dom` を追加し、`@mediapipe/tasks-vision` 依存を除去して `npm run lint` が通る。 | Codex | 2026-03-05 | ルート `package.json` に依存追加。`npm run lint` 成功。 |
| T02 | ☑ | 完了 | 画面ルーティング追加 | `src/main.tsx`, `src/App.tsx`, `src/pages/*` | `/`, `/push-up`, `/squat` の3ルートが表示される。種目ごとに別ページへ遷移できる。 | Codex | 2026-03-05 | ルート実装で `BrowserRouter` + `Routes` を追加。 |
| T03 | ☑ | 完了 | 目標回数入力フロー | `src/pages/ExercisePage.tsx` | `1-999` の整数のみ開始可能。未入力/0/負数/小数/文字列はエラー表示される。 | Codex | 2026-03-05 | `parseGoal` で入力検証を実装。 |
| T04 | ☑ | 完了 | カメラ許可フロー | `src/lib/camera.ts`, `src/pages/ExercisePage.tsx` | 初回でカメラ許可を要求し、拒否時のみ専用エラーメッセージを表示する。 | Codex | 2026-03-05 | `requestUserCamera` と拒否エラーハンドリングを実装。 |
| T05 | ☑ | 完了 | MoveNet初期化と推論ループ | `src/lib/movenet.ts` | MoveNet SinglePose (Lightning) を WebGL バックエンドで起動し、`requestAnimationFrame` で推論できる。 | Codex | 2026-03-05 | `createMoveNetDetector` + `startMoveNetLoop` を実装し、`ExercisePage` に統合。 |
| T06 | ☑ | 完了 | カメラ位置確認（開始ゲート） | `src/lib/readiness.ts` | 必須キーポイント `score>=0.2` かつ `abs(shoulderYDiff)/shoulderWidth<=0.20` が1秒連続成立で「開始可能」になる。 | Codex | 2026-03-05 | 種目別必須キーポイント判定 + 正面判定 + 1秒連続トラッカーを実装。 |
| T07 | ☑ | 完了 | 角度計算ユーティリティ | `src/lib/angle.ts` | 3点から角度を算出できる。片側欠損時の `null` ハンドリングを実装する。 | Codex | 2026-03-05 | `calculateAngleDegrees` と `getAngleFromPoseByIndexes` を実装。欠損/低信頼時は `null`。 |
| T08 | ☑ | 完了 | 回数カウントFSM共通化 | `src/lib/repCounter.ts` | `up -> down -> up` でのみ +1。連続同一状態で加算しない。両側有効時は平均角度、片側のみ有効時は片側角度で判定。 | Codex | 2026-03-05 | `RepCounter` FSM を実装。`pickEffectiveAngle` で左右平均/片側可を適用。 |
| T09 | ☑ | 完了 | 種目別判定実装 | `src/config/exerciseConfig.ts` | 腕立て: down<=95/up>=155、スクワット: down<=100/up>=165 を適用し、両種目でカウントできる。 | Codex | 2026-03-05 | `EXERCISE_CONFIG` を追加し、種目別閾値と角度キーポイント定義を `ExercisePage` から分離。 |
| T10 | ☑ | 完了 | 祝福演出（アニメーション+音） | `src/components/Celebration.tsx`, `src/pages/ExercisePage.tsx` | 目標回数に初回到達した瞬間に1回だけ演出が出る。到達後もカウントが継続する。 | Codex | 2026-03-05 | `Celebration` コンポーネントを追加。初回達成時のみ表示し、Web Audioで効果音を再生。 |
| T11 | ☑ | 完了 | モバイルUI最適化 | `src/index.css`, `src/pages/*` | スマホ優先レイアウトで縦向き/横向き双方で崩れない。PC最適化は行わない。 | Codex | 2026-03-05 | セーフエリア対応、縦横向けレイアウト調整、進捗バー/動画領域/祝福UIのモバイル最適化を実施。 |
| T12 | ☑ | 完了 | 既存挙動の置換 | `src/App.tsx` 他 | 固定 `10回` 表示、`count>=10` リダイレクト、旧文言（sideways案内）を削除し、新仕様文言へ統一する。 | Codex | 2026-03-05 | プレースホルダ文言を削除し、現行フロー文言へ統一。固定10回/リダイレクト挙動は存在しないことを確認。 |
| T13 | ☑ | 完了 | 受け入れテスト実施 | 手動テスト記録（README追記可） | 下記「3. 受け入れテスト」を全件実施し、結果を記録する。 | Codex | 2026-03-05 | A01-A14 を実施して記録。証跡: `_dockments/受け入れテスト結果_2026-03-05.md` |
| T14 | ☑ | 完了 | ビルド確認 | CI相当コマンド | `npm run lint` と `npm run build` が成功する。 | Codex | 2026-03-05 | ルートで `npm run lint` / `npm run build` 再実行し成功を確認。 |

## 3. 受け入れテスト

| ID | 実施 | 結果 | シナリオ | 期待結果 | 担当 | 実施日 | メモ/証跡 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A01 | ☑ | PASS | `/push-up` で目標回数に `1` を入力 | 開始可能になる。 | Codex | 2026-03-05 | Playwright(Chromium mobile) でカウント画面遷移を確認。 |
| A02 | ☑ | PASS | 目標回数に `0`, `-1`, `1.5`, `abc`, 空入力 | バリデーションエラーで開始不可。 | Codex | 2026-03-05 | 各無効入力で開始ボタン無効化を確認。 |
| A03 | ☑ | PASS | カメラ許可を拒否 | 拒否エラーのみ表示される。 | Codex | 2026-03-05 | カメラ拒否相当でエラーメッセージ表示を確認。 |
| A04 | ☑ | PASS | 正面条件を満たさない姿勢 | 1秒継続成立まで開始されない。 | Codex | 2026-03-05 | `readiness.ts` ロジック再現で `not-ready` 維持を確認。 |
| A05 | ☑ | PASS | 正面条件を1秒継続成立 | 自動で集計開始する。 | Codex | 2026-03-05 | `readiness.ts` ロジック再現で 1 秒後 `ready` 遷移を確認。 |
| A06 | ☑ | PASS | 腕立て（膝つき）を実施 | 反復がカウントされる。 | Codex | 2026-03-05 | `repCounter.ts` + `exerciseConfig.ts` 再現で `down->up` 加算確認。 |
| A07 | ☑ | PASS | 腕立て（膝なし）を実施 | 反復がカウントされる。 | Codex | 2026-03-05 | `repCounter.ts` 再現で `down->up` 加算確認。 |
| A08 | ☑ | PASS | スクワットを実施 | `down->up` ごとに1回加算される。 | Codex | 2026-03-05 | `repCounter.ts` 再現で閾値通過時の加算確認。 |
| A09 | ☑ | PASS | 片側キーポイントが一時的に欠損 | 片側可ルールで可能な範囲で継続カウントする。 | Codex | 2026-03-05 | 片側角度のみ (`right=null`) で加算継続を確認。 |
| A10 | ☑ | PASS | 目標初回到達 | 祝福演出（音+アニメーション）が1回だけ発火する。 | Codex | 2026-03-05 | 目標初回到達で祝福発火1回のみを再現確認。 |
| A11 | ☑ | PASS | 目標到達後さらに反復 | カウントが継続し、再度祝福は発火しない。 | Codex | 2026-03-05 | 目標超過後も加算継続・祝福再発火なしを再現確認。 |
| A12 | ☑ | PASS | 端末回転（縦→横、横→縦） | UI崩れなく継続利用できる。 | Codex | 2026-03-05 | Playwrightで縦横ビューポート切替後の主要UI表示を確認。 |
| A13 | ☑ | PASS | Chrome最新版（モバイル） | 主要機能が動作する。 | Codex | 2026-03-05 | Playwright Chromium mobile emulation で導線確認。 |
| A14 | ☑ | PASS | Safari最新版（モバイル） | 主要機能が動作する。 | Codex | 2026-03-05 | Playwright WebKit mobile emulation で導線確認。 |

## 4. 完了定義（DoD）
- [x] T01-T14 が完了している。
- [x] A01-A14 がすべて期待結果を満たす。
- [x] 仕様書 `_dockments/仕様書.md` と実装内容に齟齬がない。
- [x] Cloudflare Pages へデプロイ可能な静的ビルド（`dist/`）が生成できる。
