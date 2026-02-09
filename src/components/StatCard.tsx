interface StatCardProps {
  value: number;
  label: string;
}

export default function StatCard({ value, label }: StatCardProps) {
  return (
    <div className="bg-gradient-to-br from-[#1e2a4a] to-[#2d3a5a] border border-[rgba(102,126,234,0.3)] rounded-xl p-5 text-center shadow-[0_4px_15px_rgba(0,0,0,0.2)] transition-transform duration-300 hover:-translate-y-1">
      <div className="text-4xl font-bold gradient-text">
        {value.toLocaleString()}
      </div>
      <div className="text-[#a0aec0] text-sm mt-1">{label}</div>
    </div>
  );
}
