from kiwipiepy import Kiwi
from collections import Counter, defaultdict

STOPWORDS = {
    '것', '수', '등', '때', '중', '뿐', '바', '점', '곳', '데', '분', '줄', '셈', '터',
    '우리', '저희', '여기', '거기', '어디', '누구', '무엇', '뭐',
    '더', '좀', '잘', '그', '이', '저', '또', '막', '꼭', '딱', '쭉', '늘', '항상',
    '거의', '매우', '정말', '아주', '너무', '꽤', '상당히', '굉장히', '완전',
    '그리고', '그래서', '하지만', '그러나', '그런데', '따라서', '그러면', '그러므로',
    '및', '를', '에', '의', '은', '는', '가', '을', '와', '과', '로', '라',
    '으로', '에서', '까지', '부터', '만', '도', '처럼', '같이', '보다', '대로',
    '때문', '위해', '통해', '대해', '관해', '인해', '따라', '의해',
    '보이', '되어', '하여', '있어', '없어', '나오', '들어',
    '이런', '그런', '저런', '어떤', '모든', '각각', '이런저런',
    '하나', '둘', '셋', '넷', '다섯',
    '후', '전', '내', '외', '상', '하', '좌', '우', '약', '총', '각', '별', '매',
    '있', '없', '되', '하', '오', '가', '나', '주', '받', '알', '보', '듣', '말',
    '같', '다른', '높', '낮', '크', '작', '많', '적', '좋', '나쁨',
    '스스로', '바로', '이미', '아직', '이제', '다시', '먼저', '서로',
    '위', '아래', '앞', '뒤', '안', '밖', '속', '옆', '사이',
}

POS_CATEGORY = {
    'NNG': '체언', 'NNP': '체언', 'NNB': '체언', 'NR': '체언', 'NP': '체언',
    'VV': '용언', 'VA': '용언', 'VX': '용언', 'VCP': '용언', 'VCN': '용언',
    'MM': '관형사',
    'MAG': '부사', 'MAJ': '부사',
    'SL': '외국어', 'SH': '한자어',
}

TARGET_POS = {'NNG', 'NNP', 'SL', 'SH'}

_kiwi = None

def get_kiwi():
    global _kiwi
    if _kiwi is None:
        _kiwi = Kiwi(num_workers=0, load_default_dict=True)
    return _kiwi

def extract_morphemes(text):
    kiwi = get_kiwi()
    result = kiwi.tokenize(text)
    all_keywords = []
    pos_counters = defaultdict(Counter)

    for token in result:
        word = token.form
        pos = token.tag
        if pos not in TARGET_POS:
            continue
        if len(word) < 2:
            continue
        if word in STOPWORDS:
            continue
        category = POS_CATEGORY[pos]
        all_keywords.append(word)
        pos_counters[category][word] += 1

    return all_keywords, dict(pos_counters)
