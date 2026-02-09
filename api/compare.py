import json
from http.server import BaseHTTPRequestHandler
from collections import Counter
from api.utils.morpheme import extract_morphemes
from api.utils.scraper import get_top_post, get_post_title_content


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = json.loads(self.rfile.read(content_length))
        keyword = body.get('keyword', '')
        blog_count = body.get('blog_count', 10)
        my_text = body.get('my_text', '')

        if not keyword.strip() or not my_text.strip():
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': '키워드와 텍스트를 모두 입력해주세요.'}).encode())
            return

        my_char = len(my_text.replace(' ', '').replace('\n', ''))
        my_keywords, _ = extract_morphemes(my_text)
        my_counter = Counter(my_keywords)

        urls = get_top_post(keyword, blog_count)
        blog_results = []
        blog_counters = []

        for url in urls:
            title, content = get_post_title_content(url)
            if content:
                kws, _ = extract_morphemes(f"{title} {content}")
                blog_counter = Counter(kws)
                blog_results.append({
                    'url': url,
                    'title': title[:50] + "..." if len(title) > 50 else title,
                    'morphemes': len(kws),
                    'unique': len(blog_counter),
                })
                blog_counters.append(blog_counter)

        top4_count = min(4, len(blog_counters))
        top4_counter = Counter()
        for i in range(top4_count):
            top4_counter += blog_counters[i]

        common_keywords = []
        for word in top4_counter.keys():
            bc = sum(1 for i in range(top4_count) if word in blog_counters[i])
            if bc >= 2:
                common_keywords.append(word)

        included = [w for w in common_keywords if w in my_counter]
        missing = [w for w in common_keywords if w not in my_counter]

        result = {
            'my_stats': {
                'char_count': my_char,
                'morpheme_count': len(my_keywords),
                'unique_count': len(my_counter),
            },
            'blogs': blog_results,
            'comparison': {
                'common_keywords': common_keywords,
                'included': included,
                'missing': missing,
                'top_count': top4_count,
            },
        }

        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(result, ensure_ascii=False).encode())
