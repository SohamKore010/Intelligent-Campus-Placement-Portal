// Format reserved placeholders for display only. Never rewrite the underlying record.
export function contactLabel(value) {
  if (!value || /\.invalid$/i.test(value) || /^demo-\d+$/i.test(value)) return "Unavailable";
  return value;
}

export function campusLocation(address) {
  return address?.replace(/^demo campus\b\s*(?:[·,–-]\s*)?/i, "") || "Unavailable";
}

export function campusWebsite(website) {
  if (!website || /^https?:\/\/[^/]+\.invalid(?:\/|$)/i.test(website) ||
      /^https?:\/\/(intelligent-placement-portal|placement-portal-soham)\.onrender\.com(?:\/|$)/i.test(website)) {
    return null;
  }
  return website;
}

export function assessmentLabel(source) {
  if (source === "demo") return "Simulated";
  if (source === "student") return "Student";
  if (source === "faculty") return "Faculty";
  return "Unspecified";
}

export function simulatedCount(count) {
  return count.toLocaleString("en-IN") + " simulated student " + (count === 1 ? "record" : "records");
}
