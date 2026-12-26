# DLSiteNotice

DLsite の音声作品 24 時間ランキング（上位 5 件）を取得し、Cloudflare Workers の Cron Trigger から LINE Messaging API（broadcast）へ定期配信する Worker です。

## 構成

- `src/index.js`: エントリポイント（`scheduled`: 定期配信、`fetch`: 動作確認・原因調査用）
- `src/services/dlsiteService.js`: DLsite ランキングページの取得・パース（`cheerio` 使用）
- `src/services/lineService.js`: LINE Flex Message（カルーセル）組み立て・broadcast 送信
- `wrangler.toml`: Worker 名、互換日、Cron Trigger の設定

## 必須 Secret

Cloudflare Workers の **実行時用 Secret** として以下を設定します。

| Secret 名 | 内容 |
| --- | --- |
| `LINE_CHANNEL_ACCESS_TOKEN` | LINE Messaging API のチャネルアクセストークン |

> **注意: Settings にはシークレットの登録場所が 2 種類あります**
> - ❌ **Settings → Build → Variables and Secrets**（ビルド時専用。実行中の Worker の `env` には渡りません）
> - ⭕ **Settings → Variables and Secrets**（実行時用。`LINE_CHANNEL_ACCESS_TOKEN` は**こちら**に登録してください）
>
> CLI から登録する場合は、実行時用の Secret として直接登録できます。
> ```powershell
> npx wrangler secret put LINE_CHANNEL_ACCESS_TOKEN
> ```

## Cloudflare ダッシュボードでの確認・操作

### 1. URL（`workers.dev`）のオン / オフ
- **Workers & Pages → `dlsite-notice` → Settings → Domains & Routes**
- `workers.dev` の **Enable / Disable** で公開 URL を切り替えられます。
- 通常運用時は **Disable（オフ）** にしておいて問題ありません。URL をオフにしても Cron Trigger は動き続けます。

### 2. Cron Trigger の確認
- **Workers & Pages → `dlsite-notice` → Settings → Trigger Events → Cron Triggers**
- 設定中のスケジュールや実行状況を確認できます。
- Cron は **UTC** 指定です（例: `0 12 * * *` = 毎日 日本時間 21:00）。スケジュール自体は `wrangler.toml` の `[triggers]` で管理しています。

## 動作確認・原因調査用エンドポイント

`workers.dev` を一時的にオンにした状態で利用できます（確認後は再度オフにしてください）。

- `GET /`: DLsite の取得結果を JSON で返します（LINE 送信は行いません）
- `GET /?send=1`: 実際に LINE へ送信し、結果またはエラー内容（＋安全な `env` 診断情報）を JSON で返します
  - トークンの値そのものはレスポンスに含まれません。
  - 第三者に URL を知られて連打されると LINE の配信上限を消費する可能性があるため、確認後は URL をオフにしてください。

## ローカル開発・検証

```powershell
# ローカル起動（Cron テスト可）
npm run dev
# または
npx wrangler dev --test-scheduled

# バンドル確認のみ
npx wrangler deploy --dry-run

# リアルタイムログ確認
npx wrangler tail
```
