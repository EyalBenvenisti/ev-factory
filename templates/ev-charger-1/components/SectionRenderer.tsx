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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id={id} className="text-3xl font-bold text-gray-900 mb-6">
          {section.heading}
        </h2>
        <div
          className="prose prose-lg max-w-none text-gray-700"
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
  const bg = bgColor === "gray" ? "bg-gray-50" : "bg-white";
  const id = `section-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section aria-labelledby={id} className={`py-16 ${bg}`}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id={id} className="text-3xl font-bold text-gray-900 mb-4">
          {section.heading}
        </h2>
        {section.body && (
          <div
            className="prose prose-lg max-w-none text-gray-700 mb-8"
            dangerouslySetInnerHTML={renderMarkdown(section.body ?? "")}
          />
        )}
        {section.items && section.items.length > 0 && (
          <ul className="space-y-3">
            {section.items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="flex-shrink-0 mt-1 w-6 h-6 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-sm">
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
                <span className="text-gray-700 text-lg" dangerouslySetInnerHTML={renderMarkdown(item)} />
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
  const bg = bgColor === "gray" ? "bg-gray-50" : "bg-white";
  const id = `section-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <section aria-labelledby={id} className={`py-16 ${bg}`}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id={id} className="text-3xl font-bold text-gray-900 mb-4">
          {section.heading}
        </h2>
        {section.body && (
          <div
            className="prose prose-lg max-w-none text-gray-700 mb-8"
            dangerouslySetInnerHTML={renderMarkdown(section.body ?? "")}
          />
        )}
        {section.items && section.items.length > 0 && (
          <ol className="space-y-4">
            {section.items.map((item, idx) => (
              <li key={idx} className="flex gap-4 items-start">
                <span className="flex-shrink-0 w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-sm shadow-md">
                  {idx + 1}
                </span>
                <p className="text-gray-700 text-lg pt-1" dangerouslySetInnerHTML={renderMarkdown(stripLeadingNumber(item))} />
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function HighlightSection({
  section,
  bgColor,
}: {
  section: ContentSection;
  bgColor: string;
}) {
  const id = `section-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  // Highlight sections always use a subtle brand background
  return (
    <section aria-labelledby={id} className="py-16 bg-primary-50 border-y border-primary-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-start gap-4 mb-6">
          <span className="flex-shrink-0 text-3xl">💡</span>
          <h2 id={id} className="text-3xl font-bold text-gray-900">
            {section.heading}
          </h2>
        </div>
        <div
          className="prose prose-lg max-w-none text-gray-700"
          dangerouslySetInnerHTML={renderMarkdown(section.body ?? "")}
        />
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
