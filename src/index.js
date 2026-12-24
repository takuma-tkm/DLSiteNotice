import { get24hRanking } from "./services/dlsiteService.js";
import {
  createCarouselObject,
  createFlexMessage,
  pushMessages,
} from "./services/lineService.js";

const RANKING_COUNT = 5;

/**
 * GAS の Program.BatchMain() 相当の処理
 */
async function batchMain(env) {
  console.log("BatchMain started.");
  const results = await get24hRanking(RANKING_COUNT);
  console.log(`Fetched ${results.length} ranking items.`);

  if (results.length === 0) {
    console.log("No ranking items found. Skipping LINE broadcast.");
    return { count: 0, skipped: true, results: [] };
  }

  const carousels = results.map((result) => createFlexMessage(result));
  const messages = [
    {
      type: "text",
      text: "本日のランキングを配信いたします。",
    },
    {
      type: "flex",
      altText: "ランキング",
      contents: createCarouselObject(carousels),
    },
  ];

  await pushMessages(messages, env.LINE_CHANNEL_ACCESS_TOKEN);
  console.log(`Broadcasted ${results.length} ranking items.`);
  return { count: results.length, results };
}

export default {
  // 動作確認用 HTTP エンドポイント
  // ?send=1 を付けたときだけ LINE 送信を実行する（確認後は URL を再閉鎖し、この分岐も削除推奨）
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const shouldSend = url.searchParams.get("send") === "1";

    try {
      if (shouldSend) {
        const result = await batchMain(env);
        return Response.json({ ok: true, sent: true, ...result });
      }

      const results = await get24hRanking(RANKING_COUNT);
      return Response.json({ ok: true, sent: false, count: results.length, results });
    } catch (err) {
      console.error("Test fetch failed:", err);
      return Response.json(
        {
          ok: false,
          sent: shouldSend,
          error: err instanceof Error ? err.message : String(err),
          envKeys: Object.keys(env || {}),
          tokenType: typeof env?.LINE_CHANNEL_ACCESS_TOKEN,
          tokenLength:
            typeof env?.LINE_CHANNEL_ACCESS_TOKEN === "string"
              ? env.LINE_CHANNEL_ACCESS_TOKEN.length
              : null,
        },
        { status: 500 }
      );
    }
  },

  // Cloudflare Cron Trigger から定期実行されるエントリポイント
  async scheduled(controller, env, ctx) {
    try {
      await batchMain(env);
    } catch (err) {
      console.error("BatchMain failed:", err);
      throw err;
    }
  },
};
