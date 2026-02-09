// 한국어 형태소 추출 (kiwipiepy 대체 - 정규식 기반 명사 추출)
// Vercel 서버리스 환경에서 Python 없이 동작

const STOPWORDS = new Set([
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
]);

// 한국어 조사/어미 패턴 (단어 끝에서 제거)
const SUFFIX_PATTERNS = [
  // 긴 것부터 매칭
  /(?:으로부터|으로서는|이라는|에서는|으로는|에게서|로부터|이라고|라고는|입니다|습니다|했습니다|됩니다|겠습니다)$/,
  /(?:에서|으로|에게|부터|까지|처럼|같이|보다|대로|라고|에는|으론|이라|라는|이며|이고|이나|한다|된다|하는|되는|하고|되고|하며|되며)$/,
  /(?:은|는|이|가|을|를|의|와|과|로|라|도|만|나|며|고|서|면|니|게|요|죠|건|씩|쯤|째|들)$/,
];

// 영문/숫자+한글 복합어에서 영문 추출
const ENGLISH_PATTERN = /[a-zA-Z]{2,}/g;

// 한자어 패턴 (한자 문자)
const HANJA_PATTERN = /[\u4e00-\u9fff]{2,}/g;

/**
 * 텍스트에서 키워드 추출 (명사 중심)
 * - 한글 2글자 이상 명사 추출
 * - 영문 2글자 이상 단어 추출
 * - 불용어 필터링
 */
export function extractMorphemes(text: string): {
  keywords: string[];
  posCounters: Record<string, Record<string, number>>;
} {
  const posCounters: Record<string, Record<string, number>> = {};
  const allKeywords: string[] = [];

  // 1) 영문 단어 추출
  const englishWords = text.match(ENGLISH_PATTERN) || [];
  for (const word of englishWords) {
    const lower = word.toLowerCase();
    if (lower.length >= 2 && !STOPWORDS.has(lower)) {
      if (!posCounters['외국어']) posCounters['외국어'] = {};
      posCounters['외국어'][lower] = (posCounters['외국어'][lower] || 0) + 1;
      allKeywords.push(lower);
    }
  }

  // 2) 한자어 추출
  const hanjaWords = text.match(HANJA_PATTERN) || [];
  for (const word of hanjaWords) {
    if (!posCounters['한자어']) posCounters['한자어'] = {};
    posCounters['한자어'][word] = (posCounters['한자어'][word] || 0) + 1;
    allKeywords.push(word);
  }

  // 3) 한글 명사 추출
  // 공백/줄바꿈으로 분리
  const tokens = text.split(/[\s,.!?;:'"()\[\]{}<>\/\\|~`@#$%^&*+=\n\r\t]+/);

  for (const raw of tokens) {
    // 한글만 추출
    const hangulMatch = raw.match(/[가-힣]+/g);
    if (!hangulMatch) continue;

    for (let word of hangulMatch) {
      if (word.length < 2) continue;

      // 조사/어미 제거
      for (const pattern of SUFFIX_PATTERNS) {
        const stripped = word.replace(pattern, '');
        if (stripped.length >= 2) {
          word = stripped;
          break;
        }
      }

      if (word.length < 2) continue;
      if (STOPWORDS.has(word)) continue;

      // N-gram 방식: 2~4글자 서브워드도 추출 (복합명사 분해)
      const words = extractSubwords(word);
      for (const w of words) {
        if (w.length >= 2 && !STOPWORDS.has(w)) {
          if (!posCounters['체언']) posCounters['체언'] = {};
          posCounters['체언'][w] = (posCounters['체언'][w] || 0) + 1;
          allKeywords.push(w);
        }
      }
    }
  }

  return { keywords: allKeywords, posCounters };
}

/**
 * 복합명사에서 서브워드 추출
 * 원본 단어를 그대로 반환 (6글자 이상이면 2~3글자 서브워드도 추가)
 */
function extractSubwords(word: string): string[] {
  const result = [word];

  // 6글자 이상인 복합어만 분해 시도
  if (word.length >= 6) {
    // 2글자, 3글자 서브워드 추출
    for (let len = 2; len <= 3; len++) {
      for (let i = 0; i <= word.length - len; i++) {
        const sub = word.substring(i, i + len);
        if (!STOPWORDS.has(sub)) {
          result.push(sub);
        }
      }
    }
  }

  return result;
}

/**
 * Counter 유틸리티
 */
export function countKeywords(keywords: string[]): Record<string, number> {
  const counter: Record<string, number> = {};
  for (const word of keywords) {
    counter[word] = (counter[word] || 0) + 1;
  }
  return counter;
}

/**
 * most_common 정렬
 */
export function mostCommon(counter: Record<string, number>): [string, number][] {
  return Object.entries(counter).sort((a, b) => b[1] - a[1]);
}
