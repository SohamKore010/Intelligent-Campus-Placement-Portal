const test = require("node:test");
const assert = require("node:assert/strict");
const { placementStatsByYear } = require("../services/placementStats");

function student(graduationYear, offers) {
  return { academic: { graduationYear }, placement: { offers } };
}

test("one student can have several offers, predictions count as none", () => {
  const results = placementStatsByYear([
    student(2027, [{ ctc: 600000 }, { ctc: 1000000 }]),
    { ...student(2027, []), predictions: { placement_probability: 0.99, salary: 900000 } },
    student(2028, [{ ctc: 750000 }]),
  ]);
  assert.deepEqual(results[2027], {
    totalStudents: 2, placedStudents: 1, placementRate: "50.00%",
    offerCount: 2, packageCount: 2, lowestPackage: 6, highestPackage: 10,
    medianPackage: 8, averagePackage: 8,
  });
  assert.equal(results[2028].medianPackage, 7.5);
});

test("missing salary counts toward hires but does not lower average package", () => {
  const stats = placementStatsByYear([student(2027, [{}]), student(2027, [{ ctc: 900000 }])]);
  assert.equal(stats[2027].placedStudents, 2);
  assert.equal(stats[2027].offerCount, 2);
  assert.equal(stats[2027].packageCount, 1);
  assert.equal(stats[2027].averagePackage, 9);
  assert.deepEqual(placementStatsByYear([]), {});
});
