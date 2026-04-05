import { ContentSection } from "@/lib/siteConfig";

/** Lightweight markdown → HTML: bold, italic, line breaks, links */
function renderMarkdown(text: string) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" class="text-primary-600 underline hover:text-primary-700">$1</a>'
    )
    .replace(/\n/g, "<br />");
  return { __html: html };
}

/** Strip leading "1. ", "2. ", "Step 1:", etc. since we render our own numbers */
function stripLeadingNumber(text: string): string {
  return text.replace(/^\d+\.\s*/, "").replace(/^Step\s+\d+[:\s]*/i, "");
}

interface SectionRendererProps {
  section: ContentSection;
  bgColor?: "white" | "gray";
}

function TextSection({
  section,
  bgColor,
}: {
  section: ContentSection;
  bgColor: string;
}) {
  const bg = bgColor === "gray" ? "bg-gray-50" : "bg-white";
  const id = `section-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section aria-labelledby={id} className={`py-16 ${bg}`}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Accent bar above heading */}
        <div className="w-12 h-1 bg-primary-500 rounded mb-5" />
        <h2 id={id} className="text-3xl font-bold text-gray-900 mb-6 leading-snug">
          {section.heading}
        </h2>
        <div
          className="prose prose-lg prose-p:text-gray-700 prose-strong:text-gray-900 prose-li:text-gray-700 max-w-none"
          dangerouslySetInnerHTML={renderMarkdown(section.body ?? "")}
        />
      </div>
    </section>
  );
}

function ChecklistSection({
  section,
  bgColor,
}: {
  section: ContentSection;
  bgColor: string;
}) {
  // Checklists always get a very light green tint so they stand out as "qualifying" content
  const id = `section-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section aria-labelledby={id} className="py-16 bg-emerald-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="w-12 h-1 bg-emerald-500 rounded mb-5" />
        <h2 id={id} className="text-3xl font-bold text-gray-900 mb-4 leading-snug">
          {section.heading}
        </h2>
        {section.body && (
          <div
            className="prose prose-lg prose-p:text-gray-700 max-w-none mb-8"
            dangerouslySetInnerHTML={renderMarkdown(section.body ?? "")}
          />
        )}
        {section.items && section.items.length > 0 && (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4">
            {section.items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 bg-white rounded-xl px-4 py-3 shadow-sm border border-emerald-100">
                <span className="flex-shrink-0 mt-0.5 w-6 h-6 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-sm">
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </span>
                <span className="text-gray-800 text-base font-medium leading-snug" dangerouslySetInnerHTML={renderMarkdown(item)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function StepsSection({
  section,
  bgColor,
}: {
  section: ContentSection;
  bgColor: string;
}) {
  // Steps always get a dark slate bg so they read as a distinct "process" block
  const id = `section-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section aria-labelledby={id} className="py-16 bg-slate-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="w-12 h-1 bg-primary-400 rounded mb-5" />
        <h2 id={id} className="text-3xl font-bold text-white mb-4 leading-snug">
          {section.heading}
        </h2>
        {section.body && (
          <p className="text-slate-300 text-lg mb-10 max-w-2xl">
            {section.body}
          </p>
        )}
        {section.items && section.items.length > 0 && (
          <ol className="relative">
            {/* Vertical connector line */}
            <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-slate-700 hidden sm:block" />
            <div className="space-y-6">
              {section.items.map((item, idx) => (
                <li key={idx} className="flex gap-5 items-start relative">
                  {/* Step number bubble */}
                  <span className="flex-shrink-0 z-10 w-10 h-10 bg-primary-500 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-lg ring-4 ring-slate-900">
                    {idx + 1}
                  </span>
                  <div className="bg-slate-800 rounded-xl px-5 py-4 flex-1 border border-slate-700">
                    <p className="text-slate-100 text-base leading-relaxed" dangerouslySetInnerHTML={renderMarkdown(stripLeadingNumber(item))} />
                  </div>
                </li>
              ))}
            </div>
          </ol>
        )}
      </div>
    </section>
  );
}

function HighlightSection({
  section,
}: {
  section: ContentSection;
  bgColor?: string;
}) {
  const id = `section-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  // Detect if this looks like a cost/pricing section
  const isCost = /cost|price|pricing|invest|fee/i.test(section.heading);
  // Detect if this is a rebate/incentive section
  const isRebate = /rebate|incentive|credit|utility|xcel/i.test(section.heading);

  const accent = isRebate ? "amber" : "primary";
  const iconBg = isRebate ? "bg-amber-100 text-amber-600" : "bg-primary-100 text-primary-600";
  const borderColor = isRebate ? "border-amber-200" : "border-primary-200";
  const sectionBg = isRebate ? "bg-amber-50" : "bg-primary-50";
  const barColor = isRebate ? "bg-amber-500" : "bg-primary-500";
  const icon = isRebate ? "💰" : isCost ? "🔌" : "💡";

  return (
    <section aria-labelledby={id} className={`py-16 ${sectionBg} border-y ${borderColor}`}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top accent bar + icon row */}
        <div className="flex items-center gap-4 mb-6">
          <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center text-2xl flex-shrink-0`}>
            {icon}
          </div>
          <div>
            <div className={`w-10 h-1 ${barColor} rounded mb-2`} />
            <h2 id={id} className="text-3xl font-bold text-gray-900 leading-snug">
              {section.heading}
            </h2>
          </div>
        </div>

        {/* Body copy */}
        <div
          className={`prose prose-lg prose-p:text-gray-700 prose-strong:text-gray-900 max-w-none ${
            isRebate ? "prose-strong:text-amber-700" : ""
          }`}
          dangerouslySetInnerHTML={renderMarkdown(section.body ?? "")}
        />

        {/* If items exist, render as pill-row badges (good for rebate bullet points) */}
        {section.items && section.items.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-3">
            {section.items.map((item, idx) => (
              <li
                key={idx}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border ${
                  isRebate
                    ? "bg-amber-100 border-amber-300 text-amber-800"
                    : "bg-primary-100 border-primary-300 text-primary-800"
                }`}
              >
                <span>{isRebate ? "💵" : "✓"}</span>
                <span dangerouslySetInnerHTML={renderMarkdown(item)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function SectionRenderer({
  section,
  bgColor = "white",
}: SectionRendererProps) {
  const bg = bgColor || "white";

  switch (section.type) {
    case "checklist":
      return <ChecklistSection section={section} bgColor={bg} />;
    case "steps":
      return <StepsSection section={section} bgColor={bg} />;
    case "highlight":
      return <HighlightSection section={section} bgColor={bg} />;
    case "text":
    default:
      return <TextSection section={section} bgColor={bg} />;
  }
}
