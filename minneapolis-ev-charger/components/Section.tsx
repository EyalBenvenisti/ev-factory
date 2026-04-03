interface SectionProps {
  heading: string;
  body: string;
  bgColor?: "white" | "gray";
}

/** Lightweight markdown → HTML: bold, italic, line breaks, links */
function renderBody(text: string) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-primary-600 underline hover:text-primary-700">$1</a>')
    .replace(/\n/g, "<br />");
  return { __html: html };
}

export default function Section({ heading, body, bgColor = "white" }: SectionProps) {
  const bg = bgColor === "gray" ? "section-tint-bg" : "bg-white";

  return (
    <section aria-labelledby={`section-${heading.toLowerCase().replace(/\s+/g, "-")}`} className={`py-16 ${bg}`}>
      <div className="mx-auto w-full max-w-[96rem] px-5 sm:px-7 lg:px-10">
        <h2
          id={`section-${heading.toLowerCase().replace(/\s+/g, "-")}`}
          className="text-3xl font-semibold tracking-tight text-slate-900 mb-6"
        >
          {heading}
        </h2>
        <div
          className="prose prose-lg max-w-none text-slate-700"
          dangerouslySetInnerHTML={renderBody(body)}
        />
      </div>
    </section>
  );
}
