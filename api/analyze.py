import json
from http.server import BaseHTTPRequestHandler
from collections import Counter
from api.utils.morpheme import extract_morphemes


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = json.loads(self.rfile.read(content_length))
        text = body.get('text', '')

        if not text.strip():
            self.send_response(400)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': '텍스트를 입력해주세요.'}).encode())
            return

        char_with_space = len(text)
        char_no_space = len(text.replace(' ', '').replace('\n', ''))

        keywords, pos_counters = extract_morphemes(text)
        total_counter = Counter(keywords)

        pos_data = {}
        for cat in ['체언', '용언', '관형사', '부사', '외국어', '한자어']:
            if cat in pos_counters:
                cnt = pos_counters[cat]
                pos_data[cat] = {
                    'total': sum(cnt.values()),
                    'unique': len(cnt),
                    'words': cnt.most_common() if hasattr(cnt, 'most_common') else sorted(cnt.items(), key=lambda x: -x[1])
                }

        frequency_ranges = {}
        ranges_def = [
            ('10+', 10, None),
            ('5-9', 5, 9),
            ('3-4', 3, 4),
            ('2', 2, 2),
        ]
        for label, low, high in ranges_def:
            if high is None:
                group = [(w, c) for w, c in total_counter.most_common() if c >= low]
            else:
                group = [(w, c) for w, c in total_counter.most_common() if low <= c <= high]
            if group:
                frequency_ranges[label] = group

        result = {
            'char_with_space': char_with_space,
            'char_no_space': char_no_space,
            'total_morphemes': len(keywords),
            'unique_keywords': len(total_counter),
            'pos_data': pos_data,
            'frequency_ranges': frequency_ranges,
        }

        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(result, ensure_ascii=False).encode())
