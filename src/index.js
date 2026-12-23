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
  const results = await get24hRanking(RANKING_COUNT);
  if (results.length === 0) {
    console.log("No ranking items found. Skipping LINE broadcast.");
    return;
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
}

export default {
  // 動作確認用 HTTP エンドポイント（LINE 送信は行わない）
  async fetch(request, env, ctx) {
    try {
      const results = await get24hRanking(RANKING_COUNT);
      return Response.json({
        count: results.length,
        results,
      });
    } catch (err) {
      console.error(err);
      return Response.json(
        { error: err instanceof Error ? err.message : String(err) },
        { status: 500 }
      );
    }
  },

  // Cloudflare Cron Trigger から定期実行されるエントリポイント
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      batchMain(env).catch((err) => {
        console.error("BatchMain failed:", err);
      })
    );
  },
};
