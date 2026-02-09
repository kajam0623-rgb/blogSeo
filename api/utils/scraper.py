import re
import requests
from bs4 import BeautifulSoup

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7',
    'Referer': 'https://www.naver.com/'
}

POST_URL_PATTERN = re.compile(r'https?://blog\.naver\.com/([^/\?]+)/(\d+)')


def _is_ad_link(link_element):
    for parent in link_element.parents:
        if parent.name is None:
            continue
        parent_classes = ' '.join(parent.get('class', []))
        if any(kw in parent_classes.lower() for kw in ['power', '_fe_view_power', 'ad_area', 'sponsored']):
            return True
    return False


def _extract_urls_from_soup(soup, ad_urls, seen_urls, seen_blog_ids, urls, post_count):
    for section in soup.select('[class*="power"], [class*="_fe_view_power"], [class*="ad_area"]'):
        for link in section.select('a[href*="blog.naver.com"]'):
            href = link.get('href', '')
            match = POST_URL_PATTERN.search(href)
            if match:
                ad_urls.add(f"https://blog.naver.com/{match.group(1)}/{match.group(2)}")

    for link in soup.select('a[href*="blog.naver.com"]'):
        if len(urls) >= post_count:
            break
        href = link.get('href', '')
        title_text = link.get_text(strip=True)
        if not title_text or len(title_text) < 5 or title_text.isdigit():
            continue
        if 'ader.naver.com' in href:
            continue
        if _is_ad_link(link):
            continue
        match = POST_URL_PATTERN.search(href)
        if match:
            blog_id = match.group(1)
            clean_url = f"https://blog.naver.com/{blog_id}/{match.group(2)}"
            if clean_url in ad_urls or blog_id in seen_blog_ids or clean_url in seen_urls:
                continue
            seen_urls.add(clean_url)
            seen_blog_ids.add(blog_id)
            urls.append(clean_url)


def get_top_post(keyword, post_count):
    urls = []
    seen_urls = set()
    seen_blog_ids = set()
    ad_urls = set()

    try:
        search_url = f"https://search.naver.com/search.naver?ssc=tab.blog.all&sm=tab_jum&query={keyword}"
        response = requests.get(search_url, headers=HEADERS, timeout=15)
        soup = BeautifulSoup(response.text, "html.parser")
        _extract_urls_from_soup(soup, ad_urls, seen_urls, seen_blog_ids, urls, post_count)

        if len(urls) < post_count:
            search_url2 = f"https://search.naver.com/search.naver?ssc=tab.blog.all&query={keyword}&start=16"
            response2 = requests.get(search_url2, headers=HEADERS, timeout=15)
            soup2 = BeautifulSoup(response2.text, "html.parser")
            _extract_urls_from_soup(soup2, ad_urls, seen_urls, seen_blog_ids, urls, post_count)
    except Exception:
        pass

    return urls[:post_count]


def get_post_title_content(url):
    try:
        parts = url.rstrip('/').split('/')
        blog_id = parts[-2]
        log_no = parts[-1].split('?')[0]
        post_url = f"https://blog.naver.com/PostView.naver?blogId={blog_id}&logNo={log_no}"
        response = requests.get(post_url, headers=HEADERS, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')
        title_el = soup.select_one(".se-title-text")
        title = title_el.text.strip() if title_el else ""
        content_el = soup.select_one(".se-main-container")
        content = content_el.text.strip() if content_el else ""
        pure_content = content.replace('\n', ' ').replace('\u200b', '')
        return title, pure_content
    except Exception:
        return "", ""
