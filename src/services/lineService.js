const LINE_BROADCAST_API_URL = "https://api.line.me/v2/bot/message/broadcast";

/**
 * ランキング1件分の Flex Message (bubble) を作成する
 */
export function createFlexMessage(resultModel) {
  return {
    type: "bubble",
    body: {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "text",
          text: resultModel.header || "-",
          align: "center",
          weight: "bold",
          size: "lg",
        },
        {
          type: "text",
          text: resultModel.title || "-",
          weight: "bold",
          size: "md",
          wrap: true,
          margin: "sm",
        },
        {
          type: "image",
          url: resultModel.imageUrl,
          size: "4xl",
        },
        {
          type: "box",
          layout: "vertical",
          margin: "lg",
          spacing: "sm",
          contents: [
            {
              type: "box",
              layout: "baseline",
              spacing: "sm",
              contents: [
                {
                  type: "text",
                  text: `声優: ${resultModel.actors || "-"}`,
                  wrap: true,
                  color: "#666666",
                  size: "sm",
                  flex: 5,
                },
              ],
            },
            {
              type: "box",
              layout: "baseline",
              contents: [
                {
                  type: "text",
                  text: `サークル:${resultModel.creator || "-"}`,
                  flex: 5,
                  size: "sm",
                  color: "#666666",
                },
              ],
            },
            {
              type: "box",
              layout: "baseline",
              spacing: "sm",
              contents: [
                {
                  type: "text",
                  text: resultModel.sales || "-",
                  wrap: true,
                  color: "#666666",
                  size: "sm",
                  flex: 5,
                },
              ],
            },
          ],
        },
      ],
    },
    footer: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: [
        {
          type: "button",
          style: "link",
          height: "sm",
          action: {
            type: "uri",
            label: "作品詳細へ",
            uri: resultModel.href,
          },
        },
        {
          type: "box",
          layout: "vertical",
          contents: [],
          margin: "sm",
        },
      ],
      flex: 0,
    },
  };
}

/**
 * カルーセル形式の Flex Message contents を作成する
 */
export function createCarouselObject(list) {
  return {
    type: "carousel",
    contents: list,
  };
}

/**
 * LINE Messaging API (broadcast) でメッセージを一斉送信する
 */
export async function pushMessages(messages, accessToken) {
  if (!accessToken) {
    throw new Error("LINE_CHANNEL_ACCESS_TOKEN is not configured.");
  }

  const response = await fetch(LINE_BROADCAST_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `LINE Broadcast API error: HTTP ${response.status} - ${errorBody}`
    );
  }

  return response;
}
