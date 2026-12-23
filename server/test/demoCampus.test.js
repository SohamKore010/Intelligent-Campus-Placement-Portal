const test = require("node:test");
const assert = require("node:assert/strict");
const { sampleCohort, branches, recruiters } = require("../services/sampleCohort");
const { campus, isDemoSignup } = require("../services/demoCampus");

test("records span four batches with reproducible, valid role assignments", () => {
  const rows = sampleCohort(2027);
  assert.deepEqual(rows, sampleCohort(2027));
  assert.equal(rows.length, 1000);
  assert.equal(new Set(rows.map(row => row.serial)).size, 1000);
  assert.equal(new Set(rows.map(row => row.firstName + " " + row.lastName)).size, 1000);
  assert.equal(new Set(rows.map(row => row.branch)).size, branches.length);
  assert.deepEqual([...new Set(rows.map(row => row.graduationYear))], [2024, 2025, 2026, 2027]);
  assert.equal(rows.filter(row => row.offers.length).length, 712);
  assert.equal(rows.flatMap(row => row.offers).length, 836);
  for (const row of rows) {
    assert(row.offers.every(index => recruiters[index]?.[2] > 0));
    assert(row.cgpa >= 0 && row.cgpa <= 10);
  }
});

test("optional profile applies only to new self-registrations on the designated campus", () => {
  const student = { academic: { university: campus._id }, auth: {} };
  assert.equal(isDemoSignup(student), false);
  student.auth.emailVerified = false;
  assert.equal(isDemoSignup(student), true);
  student.academic.university = "other";
  assert.equal(isDemoSignup(student), false);
});
