"use client";

import { useState } from "react";

interface ExpandableProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export default function Expandable({ title, defaultOpen = true, children }: ExpandableProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-[rgba(30,42,74,0.5)] border border-[rgba(102,126,234,0.2)] rounded-xl mb-3 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left px-5 py-3 flex items-center justify-between text-[#e2e8f0] hover:bg-[rgba(102,126,234,0.1)] transition-colors cursor-pointer"
      >
        <span className="font-semibold">{title}</span>
        <span className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
          ▼
        </span>
      </button>
      {open && <div className="px-5 pb-4">{children}</div>}
    </div>
  );
}
