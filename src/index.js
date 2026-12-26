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
    const colo = request.cf?.colo ?? "unknown";
    const country = request.cf?.country ?? "unknown";
    console.log(`fetch invoked: send=${shouldSend}, colo=${colo}, country=${country}`);

    try {
      if (shouldSend) {
        const result = await batchMain(env);
        return Response.json({ ok: true, sent: true, colo, country, ...result });
      }

      const results = await get24hRanking(RANKING_COUNT);
      return Response.json({
        ok: true,
        sent: false,
        colo,
        country,
        count: results.length,
        results,
      });
    } catch (err) {
      console.error("Fetch execution failed:", err);
      return Response.json(
        {
          ok: false,
          sent: shouldSend,
          colo,
          country,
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
  // 自己 Service Binding 経由で fetch() を呼ぶことで [placement] を効かせる
  async scheduled(controller, env, ctx) {
    console.log("Scheduled trigger started. Dispatching to SELF binding...");
    const res = await env.SELF.fetch("https://internal.local/?send=1");
    const body = await res.text();
    if (!res.ok) {
      console.error(`SELF dispatch failed: HTTP ${res.status} - ${body}`);
      throw new Error(`SELF dispatch failed: HTTP ${res.status} - ${body}`);
    }
    console.log(`SELF dispatch succeeded: HTTP ${res.status} - ${body}`);
  },
};
