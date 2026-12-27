import { Info } from "lucide-react";

export default function DataInfo({ compact = false }) {
  return (
    <a
      href="/about-data.html"
      target="_blank"
      rel="noopener noreferrer"
      title="About the data (opens in a new tab)"
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md py-2 px-1 text-sm font-medium text-indigo-700 hover:underline focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <Info size={18} aria-hidden="true" />
      <span className={compact ? "sr-only sm:not-sr-only" : ""}>About the data</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
