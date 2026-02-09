const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
  'Referer': 'https://www.naver.com/',
};

const POST_URL_PATTERN = /https?:\/\/blog\.naver\.com\/([^/\?]+)\/(\d+)/;

function extractUrlsFromHtml(
  html: string,
  adUrls: Set<string>,
  seenUrls: Set<string>,
  seenBlogIds: Set<string>,
  urls: string[],
  postCount: number
) {
  // 광고 영역 URL 수집 (간단한 패턴 매칭)
  const adSectionPattern = /class="[^"]*(?:power|_fe_view_power|ad_area|sponsored)[^"]*"[^>]*>[\s\S]*?<\/(?:div|section)>/gi;
  const adSections = html.match(adSectionPattern) || [];
  for (const section of adSections) {
    const blogLinks = section.match(/https?:\/\/blog\.naver\.com\/[^/\?"]+\/\d+/g) || [];
    for (const link of blogLinks) {
      adUrls.add(link);
    }
  }

  // 블로그 링크 추출 (title 속성이나 텍스트가 있는 링크)
  const linkPattern = /<a[^>]*href="([^"]*blog\.naver\.com[^"]*)"[^>]*>([^<]{5,})<\/a>/gi;
  let match;
  while ((match = linkPattern.exec(html)) !== null && urls.length < postCount) {
    const href = match[1];
    const titleText = match[2].trim();

    if (!titleText || titleText.length < 5 || /^\d+$/.test(titleText)) continue;
    if (href.includes('ader.naver.com')) continue;

    const urlMatch = href.match(POST_URL_PATTERN);
    if (urlMatch) {
      const blogId = urlMatch[1];
      const cleanUrl = `https://blog.naver.com/${blogId}/${urlMatch[2]}`;

      if (adUrls.has(cleanUrl) || seenBlogIds.has(blogId) || seenUrls.has(cleanUrl)) continue;

      seenUrls.add(cleanUrl);
      seenBlogIds.add(blogId);
      urls.push(cleanUrl);
    }
  }
}

export async function getTopPost(keyword: string, postCount: number): Promise<string[]> {
  const urls: string[] = [];
  const seenUrls = new Set<string>();
  const seenBlogIds = new Set<string>();
  const adUrls = new Set<string>();

  try {
    const searchUrl = `https://search.naver.com/search.naver?ssc=tab.blog.all&sm=tab_jum&query=${encodeURIComponent(keyword)}`;
    const response = await fetch(searchUrl, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
    const html = await response.text();
    extractUrlsFromHtml(html, adUrls, seenUrls, seenBlogIds, urls, postCount);

    if (urls.length < postCount) {
      const searchUrl2 = `https://search.naver.com/search.naver?ssc=tab.blog.all&query=${encodeURIComponent(keyword)}&start=16`;
      const response2 = await fetch(searchUrl2, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
      const html2 = await response2.text();
      extractUrlsFromHtml(html2, adUrls, seenUrls, seenBlogIds, urls, postCount);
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

    const response = await fetch(postUrl, { headers: HEADERS, signal: AbortSignal.timeout(10000) });
    const html = await response.text();

    // 제목 추출
    const titleMatch = html.match(/class="se-title-text[^"]*"[^>]*>([\s\S]*?)<\//);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : '';

    // 본문 추출
    const contentMatch = html.match(/class="se-main-container[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/);
    const rawContent = contentMatch ? contentMatch[1] : '';
    const content = rawContent
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\u200b/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    return { title, content };
  } catch {
    return { title: '', content: '' };
  }
}
