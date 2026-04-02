import { siteConfig } from "@/lib/siteConfig";

const ICONS: Record<string, string> = {
  clock: "🕐",
  shield: "🛡️",
  star: "⭐",
  award: "🏆",
  phone: "📞",
  check: "✅",
  home: "🏠",
  tool: "🔧",
};

export default function TrustBar() {
  const indicators = siteConfig.trust_indicators;

  if (indicators.length === 0) return null;

  return (
    <section aria-label="Trust indicators" className="bg-primary-50 border-y border-primary-100 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {indicators.map((indicator, idx) => (
            <div key={idx} className="flex items-center gap-3 justify-center">
              <span className="text-2xl" role="img" aria-hidden="true">
                {ICONS[indicator.icon] || "✓"}
              </span>
              <div>
                <div className="text-lg font-bold text-primary-900">
                  {indicator.value}
                </div>
                <div className="text-sm text-primary-700">{indicator.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
