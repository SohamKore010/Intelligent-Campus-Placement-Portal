import { simulatedCount } from "../Portal/recordLabels.js";
import { jsPDF } from "jspdf";

// Draw the report directly so CSS color formats and viewport size cannot affect export.
export function createAnalyticsPdf({ samples, filters, totalStudents, totalPlaced, placementRate,
  averagePackage, placementStats, companyData, roleData, cgpaData, backlogData }) {
  const pdf = new jsPDF("p", "mm", "a4");
  const navy = "#172554";
  const slate = "#475569";
  const accent = "#4338ca";
  const text = (value, x, y, size = 10, color = navy, bold = false, align = "left") => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size).setTextColor(color).text(String(value), x, y, { align });
  };
  let y;
  function page(title) {
    if (y !== undefined) pdf.addPage();
    text("CAMPUS PLACEMENTS", 16, 16, 9, accent, true);
    text(title, 16, 29, 19, navy, true);
    pdf.setDrawColor("#cbd5e1").line(16, 278, 194, 278);
    text(samples ? "Includes " + simulatedCount(samples) + "." : "Faculty analytics   /   Recorded offers only", 16, 286, 9, slate);
    text(pdf.getNumberOfPages(), 194, 286, 9, slate, false, "right");
    y = 42;
  }
  function ensureSpace(height, title) {
    if (y + height > 273) page(title);
  }
  page("Faculty Analytics Dashboard");
  const labels = { degreeProgram: "Degree", branch: "Branch", section: "Section", graduationYear: "Year" };
  const selection = Object.entries(filters).filter(([, value]) => value)
    .map(([key, value]) => labels[key] + " " + value).join("   /   ");
  for (const line of pdf.splitTextToSize(selection || "All programs and graduation years", 175)) {
    ensureSpace(7, "Selected filters");
    text(line, 16, y, 10, slate);
    y += 6;
  }
  ensureSpace(37, "Placement summary");
  const metrics = [
    ["Students", totalStudents], ["Placed", totalPlaced],
    ["Placement rate", placementRate + "%"], ["Avg. package", averagePackage.toFixed(2) + " LPA"],
  ];
  metrics.forEach(([label, value], index) => {
    const x = 16 + index * 45;
    pdf.setFillColor("#eef2ff").roundedRect(x, y + 3, 43, 24, 2, 2, "F");
    text(label, x + 3, y + 11, 9, slate);
    text(value, x + 3, y + 21, 13, accent, true);
  });
  y += 38;
  const cohorts = Object.entries(placementStats);
  const columns = [16, 56, 81, 108, 136, 163, 194];
  function tableHeader() {
    text("Placements by year", 16, y, 13, navy, true);
    y += 8;
    text("Annual packages in LPA. Each student counts once, even with multiple offers.", 16, y, 9, slate);
    y += 10;
    ["Year", "Placed / total", "Rate", "Offers", "Low", "Median", "High"].forEach((label, i) =>
      text(label, columns[i], y, 9, accent, true, i ? "right" : "left"));
    y += 8;
  }
  ensureSpace(38, "Placement summary");
  tableHeader();
  if (!cohorts.length) text("No students match these filters.", 16, y, 10, slate);
  for (const [year, stats] of cohorts) {
    if (y + 8 > 273) { page("Placements continued"); tableHeader(); }
    const packages = [stats.lowestPackage, stats.medianPackage, stats.highestPackage]
      .map(amount => stats.packageCount ? amount.toFixed(2) : "-");
    [year, stats.placedStudents + " / " + stats.totalStudents, stats.placementRate,
      stats.offerCount, ...packages].forEach((value, i) =>
      text(value, columns[i], y, 9, navy, false, i ? "right" : "left"));
    y += 8;
  }
  y += 10;
  function bars(title, rows, color) {
    ensureSpace(18 + 8 * rows.length, "Placement breakdown");
    text(title, 16, y, 13, navy, true);
    y += 10;
    const max = Math.max(1, ...rows.map(([, count]) => count));
    if (!rows.length) { text("No recorded offers.", 16, y, 10, slate); y += 8; }
    for (const [label, count] of rows) {
      const lines = pdf.splitTextToSize(label, 66);
      ensureSpace(8 + lines.length * 4, title);
      text(lines.length > 1 ? lines[0] + "..." : label, 16, y, 9);
      pdf.setFillColor("#f1f5f9").rect(90, y - 3, 86, 3, "F");
      if (count) pdf.setFillColor(color).rect(90, y - 3, 86 * count / max, 3, "F");
      text(count, 194, y, 9, navy, true, "right");
      y += 8;
    }
    y += 7;
  }
  bars("Top recruiters by offers", companyData.map(d => [d.company, d.count]), accent);
  bars("Offers by role", roleData.map(d => [d.role, d.count]), "#0f766e");
  page("Academic profile");
  bars("Students by CGPA", cgpaData.map(d => [d.range, d.count]), accent);
  bars("Students by backlog status", backlogData.map(d => [d.name, d.value]), "#0f766e");
  return pdf;
}
