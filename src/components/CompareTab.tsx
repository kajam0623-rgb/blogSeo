"use client";

import { useState } from "react";
import StatCard from "./StatCard";
import KeywordTag from "./KeywordTag";

interface BlogResult {
  url: string;
  title: string;
  morphemes: number;
  unique: number;
}

interface ComparisonResult {
  my_stats: {
    char_count: number;
    morpheme_count: number;
    unique_count: number;
  };
  blogs: BlogResult[];
  comparison: {
    common_keywords: string[];
    included: string[];
    missing: string[];
    top_count: number;
  };
}

export default function CompareTab() {
  const [keyword, setKeyword] = useState("");
  const [blogCount, setBlogCount] = useState(10);
  const [myText, setMyText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState("");

  const handleCompare = async () => {
    if (!keyword.trim() || !myText.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, blog_count: blogCount, my_text: myText }),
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
        🔍 검색 설정
      </h2>

      <div className="flex gap-4 mb-6">
        <div className="flex-1">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="예: 맛집 추천"
            className="w-full bg-[rgba(30,42,74,0.8)] border border-[rgba(102,126,234,0.3)] rounded-xl px-4 py-3 text-[#e2e8f0] placeholder-[#4a5568] focus:outline-none focus:border-[#667eea] transition-colors"
          />
        </div>
        <div className="w-28">
          <input
            type="number"
            value={blogCount}
            onChange={(e) => setBlogCount(Math.min(20, Math.max(1, Number(e.target.value))))}
            min={1}
            max={20}
            className="w-full bg-[rgba(30,42,74,0.8)] border border-[rgba(102,126,234,0.3)] rounded-xl px-4 py-3 text-[#e2e8f0] text-center focus:outline-none focus:border-[#667eea] transition-colors"
          />
          <div className="text-[#a0aec0] text-xs text-center mt-1">블로그 수</div>
        </div>
      </div>

      <h2 className="text-[#667eea] text-xl font-semibold mb-4 pl-4 border-l-4 border-[#667eea]">
        📝 내 글 입력
      </h2>

      <textarea
        value={myText}
        onChange={(e) => setMyText(e.target.value)}
        placeholder="여기에 내 글을 붙여넣으세요..."
        className="w-full h-48 bg-[rgba(30,42,74,0.8)] border border-[rgba(102,126,234,0.3)] rounded-xl p-4 text-[#e2e8f0] placeholder-[#4a5568] resize-y focus:outline-none focus:border-[#667eea] transition-colors"
      />

      <div className="mt-4">
        <button
          onClick={handleCompare}
          disabled={loading || !keyword.trim() || !myText.trim()}
          className="bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white px-8 py-3 rounded-full font-semibold shadow-[0_4px_15px_rgba(102,126,234,0.4)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(102,126,234,0.6)] disabled:opacity-50 disabled:hover:translate-y-0 cursor-pointer disabled:cursor-not-allowed"
        >
          {loading ? "분석 중... (최대 60초 소요)" : "📊 비교분석"}
        </button>
      </div>

      {error && (
        <div className="mt-4 bg-gradient-to-br from-[#f093fb] to-[#f5576c] text-white px-5 py-4 rounded-xl">
          {error}
        </div>
      )}

      {loading && (
        <div className="mt-8">
          <div className="w-full bg-[rgba(30,42,74,0.8)] rounded-full h-3 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#667eea] to-[#764ba2] rounded-full animate-pulse w-2/3" />
          </div>
          <p className="text-[#a0aec0] text-sm mt-2 text-center">
            상위노출 블로그 분석 중...
          </p>
        </div>
      )}

      {result && (
        <div className="mt-8">
          <h2 className="text-[#667eea] text-xl font-semibold mb-4 pl-4 border-l-4 border-[#667eea]">
            📝 내 글 분석 결과
          </h2>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <StatCard value={result.my_stats.char_count} label="글자수" />
            <StatCard value={result.my_stats.morpheme_count} label="형태소" />
            <StatCard value={result.my_stats.unique_count} label="고유 키워드" />
          </div>

          {result.blogs.length > 0 && (
            <>
              <h2 className="text-[#667eea] text-xl font-semibold mb-4 pl-4 border-l-4 border-[#667eea]">
                📋 분석 완료된 블로그
              </h2>

              <div className="overflow-x-auto mb-6">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="text-left text-[#a0aec0] text-sm">
                      <th className="px-4 py-3 border-b border-[rgba(102,126,234,0.2)]">URL</th>
                      <th className="px-4 py-3 border-b border-[rgba(102,126,234,0.2)]">제목</th>
                      <th className="px-4 py-3 border-b border-[rgba(102,126,234,0.2)] text-right">형태소</th>
                      <th className="px-4 py-3 border-b border-[rgba(102,126,234,0.2)] text-right">고유 키워드</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.blogs.map((blog, i) => (
                      <tr key={i} className="hover:bg-[rgba(102,126,234,0.05)] transition-colors">
                        <td className="px-4 py-3 border-b border-[rgba(102,126,234,0.1)]">
                          <a
                            href={blog.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#4facfe] hover:underline text-sm"
                          >
                            {blog.url.split("/").slice(-2).join("/")}
                          </a>
                        </td>
                        <td className="px-4 py-3 border-b border-[rgba(102,126,234,0.1)] text-sm">
                          {blog.title}
                        </td>
                        <td className="px-4 py-3 border-b border-[rgba(102,126,234,0.1)] text-right text-sm">
                          {blog.morphemes.toLocaleString()}개
                        </td>
                        <td className="px-4 py-3 border-b border-[rgba(102,126,234,0.1)] text-right text-sm">
                          {blog.unique.toLocaleString()}개
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* 포함된 형태소 */}
          <div className="bg-gradient-to-br from-[#1e2a4a] to-[#2d3a5a] border border-[rgba(102,126,234,0.3)] rounded-xl p-5 my-4">
            <div className="text-[#667eea] text-sm font-semibold mb-3">
              📌 내 글에 포함된 형태소 정보 - 1위~{result.comparison.top_count}위 공통 형태소 기준
            </div>
            <div className="bg-[rgba(30,42,74,0.5)] border border-[rgba(102,126,234,0.2)] rounded-lg p-4 text-center">
              {result.comparison.included.length > 0 ? (
                <div className="flex flex-wrap justify-center">
                  {result.comparison.included.map((w) => (
                    <KeywordTag key={w} word={w} variant="included" />
                  ))}
                </div>
              ) : (
                <span className="text-[#4facfe]">공통 키워드 없음</span>
              )}
            </div>
          </div>

          {/* 미포함 형태소 */}
          <div className="bg-gradient-to-br from-[#1e2a4a] to-[#2d3a5a] border border-[rgba(240,147,251,0.3)] rounded-xl p-5 my-4">
            <div className="text-[#f093fb] text-sm font-semibold mb-3">
              ⚠️ 내 글에 미포함된 형태소 정보 - 1위~{result.comparison.top_count}위 공통 형태소 기준
            </div>
            <div className="bg-[rgba(30,42,74,0.5)] border border-[rgba(240,147,251,0.2)] rounded-lg p-4 text-center">
              {result.comparison.missing.length > 0 ? (
                <div className="flex flex-wrap justify-center">
                  {result.comparison.missing.map((w) => (
                    <KeywordTag key={w} word={w} variant="missing" />
                  ))}
                </div>
              ) : (
                <span className="text-[#4facfe]">모든 공통 키워드가 포함되어 있습니다! ✅</span>
              )}
            </div>
          </div>

          {/* 통계 요약 */}
          <div className="flex justify-center gap-8 my-5 text-[#a0aec0] text-sm">
            <span>
              📊 공통 형태소: <strong className="text-[#667eea]">{result.comparison.common_keywords.length}개</strong>
            </span>
            <span>
              ✅ 포함: <strong className="text-[#4facfe]">{result.comparison.included.length}개</strong>
            </span>
            <span>
              ❌ 미포함: <strong className="text-[#f5576c]">{result.comparison.missing.length}개</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
