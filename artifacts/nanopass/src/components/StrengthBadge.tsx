import { cn } from "@/lib/utils";

const strengthConfig = {
  weak: { label: "Weak", className: "bg-red-900/50 text-red-300 border border-red-800/50" },
  fair: { label: "Fair", className: "bg-amber-900/50 text-amber-300 border border-amber-800/50" },
  good: { label: "Good", className: "bg-blue-900/50 text-blue-300 border border-blue-800/50" },
  strong: { label: "Strong", className: "bg-green-900/50 text-green-300 border border-green-800/50" },
};

export function StrengthBadge({ strength }: { strength: string | null | undefined }) {
  if (!strength) return null;
  const config = strengthConfig[strength as keyof typeof strengthConfig] ?? strengthConfig.weak;
  return (
    <span className={cn("text-xs px-2 py-0.5 rounded font-medium font-mono", config.className)}>
      {config.label}
    </span>
  );
}
