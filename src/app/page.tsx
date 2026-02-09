"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MorphemeTab from "@/components/MorphemeTab";
import CompareTab from "@/components/CompareTab";

const TABS = [
  { id: "extract", label: "📝 내 글 형태소 추출" },
  { id: "compare", label: "📊 상위노출 비교분석" },
] as const;

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>("extract");

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Header />

      <div className="flex gap-2 bg-[rgba(30,42,74,0.5)] p-2 rounded-xl mb-8">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-3 px-5 rounded-lg font-medium transition-all duration-300 cursor-pointer ${
              activeTab === tab.id
                ? "bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white shadow-lg"
                : "text-[#a0aec0] hover:text-white hover:bg-[rgba(102,126,234,0.1)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "extract" && <MorphemeTab />}
      {activeTab === "compare" && <CompareTab />}

      <Footer />
    </div>
  );
}
