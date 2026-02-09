import * as cheerio from 'cheerio';

const HEADERS: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
  'Referer': 'https://www.naver.com/',
};

const POST_URL_PATTERN = /https?:\/\/blog\.naver\.com\/([^/\?]+)\/(\d+)/;

type AnyNode = Parameters<cheerio.CheerioAPI>[0] extends infer T ? T extends string ? never : T : never;

function isAdLink($: cheerio.CheerioAPI, el: AnyNode): boolean {
  let current = $(el).parent();
  while (current.length) {
    const classes = (current.attr('class') || '').toLowerCase();
    if (['power', '_fe_view_power', 'ad_area', 'sponsored'].some(kw => classes.includes(kw))) {
      return true;
    }
    current = current.parent();
  }
  return false;
}

function extractUrlsFromSoup(
  $: cheerio.CheerioAPI,
  adUrls: Set<string>,
  seenUrls: Set<string>,
  seenBlogIds: Set<string>,
  urls: string[],
  postCount: number
) {
  // 1단계: 광고 영역 URL 수집
  $('[class*="power"], [class*="_fe_view_power"], [class*="ad_area"]').each((_, section) => {
    $(section).find('a[href*="blog.naver.com"]').each((_, link) => {
      const href = $(link).attr('href') || '';
      const match = href.match(POST_URL_PATTERN);
      if (match) {
        adUrls.add(`https://blog.naver.com/${match[1]}/${match[2]}`);
      }
    });
  });

  // 2단계: 블로그 링크 추출
  $('a[href*="blog.naver.com"]').each((_, link) => {
    if (urls.length >= postCount) return false;

    const href = $(link).attr('href') || '';
    const titleText = $(link).text().trim();

    if (!titleText || titleText.length < 5 || /^\d+$/.test(titleText)) return;
    if (href.includes('ader.naver.com')) return;
    if (isAdLink($, link)) return;

    const match = href.match(POST_URL_PATTERN);
    if (match) {
      const blogId = match[1];
      const cleanUrl = `https://blog.naver.com/${blogId}/${match[2]}`;

      if (adUrls.has(cleanUrl) || seenBlogIds.has(blogId) || seenUrls.has(cleanUrl)) return;

      seenUrls.add(cleanUrl);
      seenBlogIds.add(blogId);
      urls.push(cleanUrl);
    }
  });
}

export async function getTopPost(keyword: string, postCount: number): Promise<string[]> {
  const urls: string[] = [];
  const seenUrls = new Set<string>();
  const seenBlogIds = new Set<string>();
  const adUrls = new Set<string>();

  try {
    const searchUrl = `https://search.naver.com/search.naver?ssc=tab.blog.all&sm=tab_jum&query=${encodeURIComponent(keyword)}`;
    const response = await fetch(searchUrl, { headers: HEADERS });
    const html = await response.text();
    const $ = cheerio.load(html);
    extractUrlsFromSoup($, adUrls, seenUrls, seenBlogIds, urls, postCount);

    if (urls.length < postCount) {
      const searchUrl2 = `https://search.naver.com/search.naver?ssc=tab.blog.all&query=${encodeURIComponent(keyword)}&start=16`;
      const response2 = await fetch(searchUrl2, { headers: HEADERS });
      const html2 = await response2.text();
      const $2 = cheerio.load(html2);
      extractUrlsFromSoup($2, adUrls, seenUrls, seenBlogIds, urls, postCount);
    }
  } catch {
    // 검색 실패 시 빈 배열 반환
  }

  return urls.slice(0, postCount);
}

export async function getPostTitleContent(url: string): Promise<{ title: string; content: string }> {
  try {
    const parts = url.replace(/\/$/, '').split('/');
    const blogId = parts[parts.length - 2];
    const logNo = parts[parts.length - 1].split('?')[0];
    const postUrl = `https://blog.naver.com/PostView.naver?blogId=${blogId}&logNo=${logNo}`;

    const response = await fetch(postUrl, { headers: HEADERS });
    const html = await response.text();
    const $ = cheerio.load(html);

    const title = $('.se-title-text').text().trim();
    const content = $('.se-main-container').text().trim()
      .replace(/\n/g, ' ')
      .replace(/\u200b/g, '');

    return { title, content };
  } catch {
    return { title: '', content: '' };
  }
}
