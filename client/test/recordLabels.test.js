import test from "node:test";
import assert from "node:assert/strict";
import { assessmentLabel, contactLabel, campusLocation, campusWebsite, simulatedCount } from "../src/components/Portal/recordLabels.js";
import { createAnalyticsPdf } from "../src/components/Faculty/analyticsPdf.js";

test("placeholder contacts are unavailable while ordinary contact values stay unchanged", () => {
  for (const value of ["sample1001@students.invalid", "demo@example.invalid", "Demo-1234", undefined]) {
    assert.equal(contactLabel(value), "Unavailable");
  }
  for (const value of ["9876543210", "demo@example.org"]) assert.equal(contactLabel(value), value);
  assert.equal(campusLocation("Demo campus · Maharashtra, India"), "Maharashtra, India");
  assert.equal(campusLocation("Pune, Maharashtra"), "Pune, Maharashtra");
  assert.equal(campusWebsite("https://intelligent-placement-portal.onrender.com/login/student"), null);
  assert.equal(campusWebsite("https://example.org"), "https://example.org");
});

test("assessment sources and student counts retain their meaning", () => {
  assert.equal(assessmentLabel("demo"), "Simulated");
  assert.equal(assessmentLabel("student"), "Student");
  assert.equal(assessmentLabel("faculty"), "Faculty");
  assert.equal(simulatedCount(1), "1 simulated student record");
  assert.equal(simulatedCount(10000), "10,000 simulated student records");
});

test("the PDF identifies simulated records only when they are included", () => {
  for (const samples of [0, 1, 2020]) {
    const pdf = createAnalyticsPdf({ samples, filters: {}, totalStudents: 2020, totalPlaced: 20,
      placementRate: 0.99, averagePackage: 6, placementStats: {}, companyData: [], roleData: [],
      cgpaData: [], backlogData: [] });
    const out = pdf.output();
    assert.equal(out.includes("simulated student"), samples > 0);
    if (samples) assert.equal(out.split(simulatedCount(samples)).length - 1, pdf.getNumberOfPages());
    assert(!out.includes("Demo report"));
  }
});
