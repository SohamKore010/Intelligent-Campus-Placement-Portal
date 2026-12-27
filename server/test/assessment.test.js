const test = require("node:test");
const assert = require("node:assert/strict");
const { assessmentInput, assessmentExperience, featureFilters } = require("../services/assessment");
const { sampleCohort } = require("../services/sampleCohort");
const scores = require("../data/demoAssessments.json");

const valid = {
  branch: "Information Technology", cgpa: "8.3", avg_test_score: 0, technical_score: 93,
  aptitude_score: 90, num_projects: 2, num_internships: 0, skills: [" Python ", "Python"],
};

test("accepts zeros, normalizes skills and ignores supplied results and identities", () => {
  assert.deepEqual(assessmentInput({ ...valid, placement_probability: 1, source: "faculty", student_id: "other" }),
    { ...valid, cgpa: 8.3, skills: ["Python"] });
  for (const invalid of [{ branch: "Unknown" }, { cgpa: 11 }, { num_projects: 0.25 }, { skills: [{}] },
    { technical_score: -1 }, { avg_test_score: " " }, { aptitude_score: null }, { num_internships: [] }]) {
    assert.equal(assessmentInput({ ...valid, ...invalid }), null);
  }
});

test("bounds are inclusive, model percentages convert once and invalid ranges are rejected", () => {
  assert.deepEqual(featureFilters({ probabilityMin: "50", probabilityMax: "100", num_projectsMax: "0",
    graduationYear: "2027", section: "B", tenthMin: "80", auth: "ignore" }), {
    "predictions.placement_probability": { $gte: 0.5, $lte: 1 },
    "predictions.num_projects": { $lte: 0 }, "academic.graduationYear": 2027,
    "academic.section": "B", "academic.tenth.percentage": { $gte: 80 },
  });
  for (const filters of [{ ageMin: "20", ageMax: "19" }, { probabilityMax: 101 }, { cgpaMin: 8, cgpaMax: 6 }, { num_internshipsMax: 1.5 },
    { technical_scoreMin: "NaN" }, { skills: {} }, { section: {} }]) {
    assert.equal(featureFilters(filters), null);
  }
});

test("each demo serial has valid features and bounded scores", () => {
  assert.equal(Object.keys(scores).length, 10000);
  for (const row of sampleCohort(2027)) {
    const score = scores[row.serial];
    assert(assessmentInput({ ...row, ...score }));
    assert(score.placement_probability >= 0 && score.placement_probability <= 1);
    assert.equal(Object.keys(score.company_probabilities).length > 0, score.placement_probability > 0.5);
    for (const match of Object.values(score.company_probabilities)) assert(match >= 0 && match <= 1);
  }
});

test("save project names and paired internship details separately from model features", () => {
  const counts = { ...valid, num_internships: 1 };
  const details = {
    projectNames: [" Campus Portal ", "Forecasting"],
    internships: [{ company: " Example ", role: " Data analyst ", extra: true }],
  };
  const input = assessmentInput(counts);
  assert.deepEqual(assessmentInput({ ...counts, ...details }), input);
  assert.deepEqual(assessmentExperience(details, input), {
    projectNames: ["Campus Portal", "Forecasting"],
    internships: [{ company: "Example", role: "Data analyst" }],
  });
  assert.deepEqual(assessmentExperience(valid, valid), { projectNames: [], internships: [] });
  for (const invalid of [
    { projectNames: ["a", "b", "c"] }, { projectNames: ["a".repeat(121)] },
    { projectNames: [null] }, { internships: [null] }, { internships: "Company" },
    { internships: [{ company: "Example", role: " " }] },
    { internships: [{ company: "", role: "Intern" }] },
  ]) assert.equal(assessmentExperience(invalid, input), null);
  assert.equal(assessmentExperience(details, valid), null);
});
