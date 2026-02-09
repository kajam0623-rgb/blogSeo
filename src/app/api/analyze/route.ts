import { NextRequest, NextResponse } from 'next/server';
import { extractMorphemes, countKeywords, mostCommon } from '@/lib/morpheme';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const text: string = body.text || '';

  if (!text.trim()) {
    return NextResponse.json({ error: '텍스트를 입력해주세요.' }, { status: 400 });
  }

  const charWithSpace = text.length;
  const charNoSpace = text.replace(/ /g, '').replace(/\n/g, '').length;

  const { keywords, posCounters } = extractMorphemes(text);
  const totalCounter = countKeywords(keywords);

  // 품사별 데이터 정리
  const posData: Record<string, { total: number; unique: number; words: [string, number][] }> = {};
  for (const cat of ['체언', '용언', '관형사', '부사', '외국어', '한자어']) {
    if (posCounters[cat]) {
      const cnt = posCounters[cat];
      const total = Object.values(cnt).reduce((a, b) => a + b, 0);
      posData[cat] = {
        total,
        unique: Object.keys(cnt).length,
        words: mostCommon(cnt),
      };
    }
  }

  // 빈도 구간별 분류
  const frequencyRanges: Record<string, [string, number][]> = {};
  const sorted = mostCommon(totalCounter);

  const rangesDef: [string, number, number | null][] = [
    ['10+', 10, null],
    ['5-9', 5, 9],
    ['3-4', 3, 4],
    ['2', 2, 2],
  ];

  for (const [label, low, high] of rangesDef) {
    const group = sorted.filter(([, c]) =>
      high === null ? c >= low : c >= low && c <= high
    );
    if (group.length > 0) {
      frequencyRanges[label] = group;
    }
  }

  return NextResponse.json({
    char_with_space: charWithSpace,
    char_no_space: charNoSpace,
    total_morphemes: keywords.length,
    unique_keywords: Object.keys(totalCounter).length,
    pos_data: posData,
    frequency_ranges: frequencyRanges,
  });
}
