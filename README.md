# Sora Note

誰かが撮った「空」に、いま手放したい言葉を紙飛行機にして飛ばすミニマルなWebアプリ。
（ZEN Study プログラミングコンテスト2026 冬 応募予定 / 締切: 2027年1月17日）

- **公開URL**：https://soranote.yuu851.workers.dev
- **GitHub**：https://github.com/yuu851/soranote

## 主な機能
- **紙飛行機で空へ手放す体験**：言葉を下に引っ張ると折りたたまれて紙飛行機になり、離すと空の色味に合わせた飛行機雲を引きながら7秒かけて空の彼方へ飛んで消えます（夜空では淡く光る飛行機になります）。
- **誰かの飛行機雲の名残**：その空でこれまでに飛び立った直近4回分の方向（左右の角度のみ）に応じて、遠くにうっすらと飛行機雲の跡が残ります（言葉自体は一切送信・保存しません）。
- **4種類の空フィルター＆自動分類**：青空・夕空/朝焼け・曇り空・夜空を色（RGB→HSV）から自動判定しつつ、投稿時に手動変更も可能です。
- **プライバシー・安全性への配慮**：
  - 入力した言葉はブラウザ内だけで消え、サーバーには一切送信・保存しません
  - 紙飛行機を飛ばした際に `POST /api/spots/:id/release` が送るのは「飛び立った横方向（`-1`〜`1` の数値1つ）」のみで、回数（`release_count`）・直近4回分の方向（`recent_directions`）・匿名の紙飛行機レコード（`planes`：`id` / `spot_id` / `direction` / `wind_count`）だけを記録します
  - 誰かの飛行機雲がある空では、名残をタップするか「風を送る」ボタンでそっと追い風を送れます（`POST /api/spots/:id/wind` は `spot` の `wind_count`、該当する紙飛行機が指定された場合はその `planeId` の `wind_count` のみ加算）
  - ブラウザ経由の写真アップロード時に、ブラウザ側（Canvas）でEXIF情報（GPS座標等）を自動削除
  - 投稿時刻は日本時間の3時間単位（例：`12/20 12〜15時`）に丸めて公開
  - 場所の公開範囲は「非公開（日本のどこか／海外のどこか）／地方／海外エリア／47都道府県」から選択可能
  - 控えめな `⋯` メニューからの報告機能（理由を保存・同一ブラウザの連打抑止・3回で自動非表示）
  - 投稿した空や飛ばした紙飛行機の追い風回数は、「自分の記録」から本人のブラウザに保存された匿名IDだけで静かに確認可能（前回閲覧時との差分は `新着 +N` で表示）
- **アクセシビリティ・スマホ対応**：`prefers-reduced-motion` 対応、スマホ操作時は余白を保ったままステージを広げ、演出中の `×` 戻るボタンあり。

## 使用技術
- **言語**：TypeScript / HTML / CSS / JavaScript
- **ランタイム / フレームワーク**：Node.js / Hono
- **データベース / 画像保存**：Supabase（PostgreSQL + Storage）
- **ホスティング**：Cloudflare Workers（Workers Static Assets）

## ローカル起動・テスト

```bash
npm install
npm test      # 自動テスト（20件）
npm run dev   # http://localhost:3000 で起動
```

※環境変数の例は `.env.example` を参照してください。

## 音源・サンプル写真について
- **風の環境音**（`public/sounds/wind.mp3`）：「効果音ラボ」の無料素材をアプリの演出音の一部として組み込んでいます（初期状態はOFF・任意ON）。
- **初期サンプル空写真**（`public/samples/*.jpg`）：実写フリー素材サイト Pexels の写真を使用しています（場所ラベルは「海外のどこか」として設定）。
  - `blue.jpg` — matemato s (`https://www.pexels.com/ja-jp/photo/5550827/`)
  - `dawn.jpg` — Aleksandar Pasaric (`https://www.pexels.com/ja-jp/photo/736049/`)
  - `sunset.jpg` — Konstantin Mishchenko (`https://www.pexels.com/ja-jp/photo/8115262/`)
  - `after-rain.jpg` — Diana (`https://www.pexels.com/ja-jp/photo/cloudscape-13214135/`)
  - `cloudy.jpg` — Magda Ehlers (`https://www.pexels.com/ja-jp/photo/cloudscape-7420052/`)
  - `night.jpg` — AMITR MEENA (AMMY) (`https://www.pexels.com/ja-jp/photo/15204389/`)
