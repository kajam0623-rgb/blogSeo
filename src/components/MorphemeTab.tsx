"use client";

import { useState } from "react";
import StatCard from "./StatCard";
import KeywordTag from "./KeywordTag";
import Expandable from "./Expandable";

interface PosData {
  total: number;
  unique: number;
  words: [string, number][];
}

interface AnalysisResult {
  char_with_space: number;
  char_no_space: number;
  total_morphemes: number;
  unique_keywords: number;
  pos_data: Record<string, PosData>;
  frequency_ranges: Record<string, [string, number][]>;
}

const POS_ORDER = ["체언", "용언", "관형사", "부사", "외국어", "한자어"];

export default function MorphemeTab() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "분석 중 오류가 발생했습니다.");
      }
      const data = await res.json();
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "알 수 없는 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-[#667eea] text-xl font-semibold mb-4 pl-4 border-l-4 border-[#667eea]">
        텍스트 입력
      </h2>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="여기에 분석할 텍스트를 붙여넣으세요..."
        className="w-full h-48 bg-[rgba(30,42,74,0.8)] border border-[rgba(102,126,234,0.3)] rounded-xl p-4 text-[#e2e8f0] placeholder-[#4a5568] resize-y focus:outline-none focus:border-[#667eea] transition-colors"
      />

      <div className="mt-4">
        <button
          onClick={handleAnalyze}
          disabled={loading || !text.trim()}
          className="bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white px-8 py-3 rounded-full font-semibold shadow-[0_4px_15px_rgba(102,126,234,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(102,126,234,0.6)] disabled:opacity-50 disabled:hover:translate-y-0 cursor-pointer disabled:cursor-not-allowed"
        >
          {loading ? "분석 중..." : "🔍 분석하기"}
        </button>
      </div>

      {error && (
        <div className="mt-4 bg-gradient-to-br from-[#f093fb] to-[#f5576c] text-white px-5 py-4 rounded-xl">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-8">
          <h2 className="text-[#667eea] text-xl font-semibold mb-4 pl-4 border-l-4 border-[#667eea]">
            📊 분석 결과
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatCard value={result.char_with_space} label="글자수 (공백포함)" />
            <StatCard value={result.char_no_space} label="글자수 (공백제외)" />
            <StatCard value={result.total_morphemes} label="추출 형태소" />
            <StatCard value={result.unique_keywords} label="고유 키워드" />
          </div>

          <h2 className="text-[#667eea] text-xl font-semibold mb-4 pl-4 border-l-4 border-[#667eea]">
            📚 품사별 형태소
          </h2>

          {POS_ORDER.map((cat) => {
            const data = result.pos_data[cat];
            if (!data) return null;
            return (
              <Expandable
                key={cat}
                title={`🏷️ ${cat} (${data.unique}개, 총 ${data.total}회)`}
              >
                <div className="flex flex-wrap">
                  {data.words.map(([word, count]) => (
                    <KeywordTag key={word} word={word} count={count} />
                  ))}
                </div>
              </Expandable>
            );
          })}

          {Object.keys(result.frequency_ranges).length > 0 && (
            <>
              <h2 className="text-[#667eea] text-xl font-semibold mt-8 mb-4 pl-4 border-l-4 border-[#667eea]">
                📊 빈도 구간별 분류
              </h2>

              {Object.entries(result.frequency_ranges).map(([label, words]) => (
                <Expandable key={label} title={`📌 ${label}회 (${words.length}개)`} defaultOpen={false}>
                  <div className="flex flex-wrap">
                    {words.map(([word, count]) => (
                      <KeywordTag key={word} word={word} count={count} />
                    ))}
                  </div>
                </Expandable>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
