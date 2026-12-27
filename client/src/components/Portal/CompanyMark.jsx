import { useState } from "react";

const aliases = {
  hcltech: "hcl",
  "hcl-technologies": "hcl",
  "tech-mahindra": "techmahindra",
  "tata-consultancy-services": "tcs",
};

// Only bundled assets are eligible for a name match. Unknown companies use initials.
const logos = new Set([
  "accenture",
  "adobe",
  "amazon",
  "deloitte",
  "google",
  "hcl",
  "ibm",
  "infosys",
  "meta",
  "microsoft",
  "tcs",
  "techmahindra",
  "wipro",
  "aravali-infrastructure",
  "coromandel-consulting",
  "deccan-data-systems",
  "kaveri-digital",
  "konkan-cloud-labs",
  "malabar-precision",
  "narmada-structures",
  "nilgiri-networks",
  "sahyadri-codeworks",
  "sahyadri-mobility",
  "satpura-technologies",
  "vindhya-automation",
]);

export function CompanyMark({ name, logo, size = 36 }) {
  const [failed, setFailed] = useState([]);
  const key = (name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-");
  const slug = Object.hasOwn(aliases, key) ? aliases[key] : key;
  const local = logos.has(slug) ? "/companies/" + slug + ".svg" : "";
  const uploaded = logo && !["/sample-employer.svg", "/placeholder.svg"].includes(logo) ? logo : "";
  const source = [uploaded, local].find((src) => src && !failed.includes(src));
  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const wide = !slug.includes("-") && local && source === local;
  return (
    <span
      className="company-mark"
      aria-hidden="true"
      style={{ width: wide ? Math.round(size * 1.75) : size, height: size }}
    >
      {source ? (
        <img
          src={source}
          alt=""
          loading="lazy"
          onError={() => setFailed((previous) => [...previous, source])}
        />
      ) : (
        <span style={{ fontSize: size * 0.38 }}>{initials}</span>
      )}
    </span>
  );
}
