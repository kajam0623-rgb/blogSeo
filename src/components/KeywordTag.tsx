interface KeywordTagProps {
  word: string;
  count?: number;
  variant?: "default" | "included" | "missing";
}

const variantClasses = {
  default: "bg-gradient-to-br from-[#667eea] to-[#764ba2] shadow-[0_2px_8px_rgba(102,126,234,0.3)]",
  included: "bg-gradient-to-br from-[#4facfe] to-[#00f2fe] shadow-[0_2px_8px_rgba(79,172,254,0.3)]",
  missing: "bg-gradient-to-br from-[#f093fb] to-[#f5576c] shadow-[0_2px_8px_rgba(240,147,251,0.3)]",
};

export default function KeywordTag({ word, count, variant = "default" }: KeywordTagProps) {
  return (
    <span className={`inline-block text-white px-3 py-1 rounded-full m-1 text-sm ${variantClasses[variant]}`}>
      {word}{count !== undefined ? ` (${count})` : ""}
      {count !== undefined && count >= 10 ? " ⚡" : ""}
    </span>
  );
}
