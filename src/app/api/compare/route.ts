import { NextRequest, NextResponse } from 'next/server';
import { extractMorphemes, countKeywords } from '@/lib/morpheme';
import { getTopPost, getPostTitleContent } from '@/lib/scraper';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const body = await request.json();
  const keyword: string = body.keyword || '';
  const blogCount: number = body.blog_count || 10;
  const myText: string = body.my_text || '';

  if (!keyword.trim() || !myText.trim()) {
    return NextResponse.json({ error: '키워드와 텍스트를 모두 입력해주세요.' }, { status: 400 });
  }

  // 내 글 분석
  const myChar = myText.replace(/ /g, '').replace(/\n/g, '').length;
  const { keywords: myKeywords } = extractMorphemes(myText);
  const myCounter = countKeywords(myKeywords);

  // 상위 블로그 검색 및 분석
  const urls = await getTopPost(keyword, blogCount);
  const blogResults: { url: string; title: string; morphemes: number; unique: number }[] = [];
  const blogCounters: Record<string, number>[] = [];

  for (const url of urls) {
    const { title, content } = await getPostTitleContent(url);
    if (content) {
      const { keywords: kws } = extractMorphemes(`${title} ${content}`);
      const blogCounter = countKeywords(kws);
      blogResults.push({
        url,
        title: title.length > 50 ? title.slice(0, 50) + '...' : title,
        morphemes: kws.length,
        unique: Object.keys(blogCounter).length,
      });
      blogCounters.push(blogCounter);
    }
  }

  // 상위 4개 블로그 기준 공통 형태소
  const top4Count = Math.min(4, blogCounters.length);

  // 상위 4개 블로그 합산
  const top4Counter: Record<string, number> = {};
  for (let i = 0; i < top4Count; i++) {
    for (const [word, count] of Object.entries(blogCounters[i])) {
      top4Counter[word] = (top4Counter[word] || 0) + count;
    }
  }

  // 2개 이상 블로그에서 등장한 키워드 = 공통 키워드
  const commonKeywords: string[] = [];
  for (const word of Object.keys(top4Counter)) {
    const bc = blogCounters.slice(0, top4Count).filter(c => word in c).length;
    if (bc >= 2) {
      commonKeywords.push(word);
    }
  }

  const included = commonKeywords.filter(w => w in myCounter);
  const missing = commonKeywords.filter(w => !(w in myCounter));

  return NextResponse.json({
    my_stats: {
      char_count: myChar,
      morpheme_count: myKeywords.length,
      unique_count: Object.keys(myCounter).length,
    },
    blogs: blogResults,
    comparison: {
      common_keywords: commonKeywords,
      included,
      missing,
      top_count: top4Count,
    },
  });
}
