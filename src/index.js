import * as cheerio from "cheerio";

export default {
  async fetch(request, env, ctx) {
    const url = "https://www.dlsite.com/maniax/works/type/=/work_type_category/audio";

    const response = await fetch(url, {
      headers: {
        "Cookie": "adultchecked=1",
        "User-Agent": "Mozilla/5.0"
      }
    });

    const html = await response.text();
    const $ = cheerio.load(html);

    const liElements = $(
      "#_works_type_ranking_swiper_container > ul > li"
    );

    return Response.json({
      status: response.status,
      htmlLength: html.length,
      liCount: liElements.length,
      firstItem: liElements.first().text().trim().substring(0, 200)
    });
  }
};
