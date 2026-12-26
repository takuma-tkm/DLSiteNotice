import * as cheerio from "cheerio";

const RANKING_URL =
  "https://www.dlsite.com/maniax/works/type/=/work_type_category/audio";

/**
 * DLsite 音声作品の24時間ランキングを取得する
 * @param {number} count 取得件数
 * @returns {Promise<Array<{header: string, title: string, href: string, actors: string, sales: string, imageUrl: string, creator: string}>>}
 */
export async function get24hRanking(count = 5) {
  const response = await fetch(RANKING_URL, {
    headers: {
      Cookie: "adultchecked=1",
      "User-Agent": "Mozilla/5.0",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch DLsite ranking: HTTP ${response.status}`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);
  const liElements = $("#_works_type_ranking_swiper_container > ul > li");
  const results = [];

  liElements.each((index, li) => {
    if (index >= count) return false;

    const anchors = $(li).find("a");
    const spans = $(li).find("span");
    const rawImgSrc = $(anchors[0]).find("img").attr("src") ?? "";
    const imageUrl = rawImgSrc.startsWith("//")
      ? `https:${rawImgSrc}`
      : rawImgSrc;

    results.push({
      header: `${index + 1}位`,
      title: $(anchors[2]).attr("title") ?? "",
      href: $(anchors[2]).attr("href") ?? "",
      actors: $(spans[2]).text(),
      sales: $(spans[5]).text(),
      imageUrl,
      creator: $(anchors[3]).text(),
    });
  });

  if (results.length === 0) {
    const title = $("title").text().trim().slice(0, 100);
    throw new Error(
      `No ranking items found (status=${response.status}, url=${response.url}, htmlLength=${html.length}, title=${JSON.stringify(title)})`
    );
  }

  return results;
}
