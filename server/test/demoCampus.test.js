const test = require("node:test");
const assert = require("node:assert/strict");
const { sampleCohort, branches, recruiters } = require("../services/sampleCohort");
const { campuses } = require("../services/demoCampuses");
const { campus, isDemoSignup } = require("../services/demoCampus");

test("records span four batches with reproducible, valid role assignments", () => {
  const rows = sampleCohort(2027);
  assert.deepEqual(rows, sampleCohort(2027));
  assert.equal(rows.length, 10000);
  assert.equal(new Set(rows.map(row => row.serial)).size, 10000);
  assert.equal(new Set(rows.map(row => row.firstName + " " + row.lastName)).size, 10000);
  assert.equal(new Set(rows.map(row => row.branch)).size, branches.length);
  assert.deepEqual([...new Set(rows.map(row => row.graduationYear))], [2024, 2025, 2026, 2027]);
  assert.equal(rows.filter(row => row.offers.length).length, 7114);
  assert.equal(rows.flatMap(row => row.offers).length, 8193);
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

test("the original 1,000 students stay in Pune and every campus has all four years and five branches", () => {
  const rows = sampleCohort(2027);
  const legacy = rows.slice(0, 1000);
  assert.deepEqual(legacy, sampleCohort(2027, 1000));
  assert.equal(legacy.filter(r => r.offers.length).length, 712);
  assert.equal(legacy.flatMap(r => r.offers).length, 836);
  assert.equal(new Set(campuses.map(c => c._id)).size, 5);
  assert.equal(new Set(campuses.map(c => c.count)).size, 5);
  assert.equal(campuses[0]._id, campus._id);
  let start = 0;
  for (const school of campuses) {
    assert(school.count >= 1800 && school.count <= 2200);
    const group = rows.slice(start, start + school.count);
    assert.equal(group.length, school.count);
    assert.equal(new Set(group.map(r => r.branch + r.graduationYear)).size, 20);
    start += school.count;
  }
  assert.equal(start, 10000);
});
