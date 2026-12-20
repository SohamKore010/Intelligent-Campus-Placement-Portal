// Company roles store annual CTC in rupees. Reports use lakhs per annum.
function placementStatsByYear(students) {
  const cohorts = new Map();
  for (const student of students) {
    const year = student.academic.graduationYear ?? "Unspecified";
    if (!cohorts.has(year)) {
      cohorts.set(year, { totalStudents: 0, placedStudents: 0, offerCount: 0, packages: [] });
    }
    const cohort = cohorts.get(year);
    cohort.totalStudents++;
    const offers = student.placement?.offers ?? [];
    if (offers.length) cohort.placedStudents++;
    cohort.offerCount += offers.length;
    for (const { ctc } of offers) {
      if (Number.isFinite(ctc) && ctc >= 0) cohort.packages.push(ctc / 100000);
    }
  }

  const results = {};
  for (const [year, { packages, totalStudents, placedStudents, offerCount }] of cohorts) {
    packages.sort((a, b) => a - b);
    const n = packages.length;
    const mid = Math.floor(n / 2);
    results[year] = {
      totalStudents,
      placedStudents,
      offerCount,
      packageCount: n,
      highestPackage: packages.at(-1) ?? 0,
      lowestPackage: packages[0] ?? 0,
      medianPackage: n ? (packages[mid] + packages[Math.floor((n - 1) / 2)]) / 2 : 0,
      averagePackage: n ? packages.reduce((sum, value) => sum + value, 0) / n : 0,
      placementRate: ((placedStudents / totalStudents) * 100).toFixed(2) + "%",
    };
  }
  return results;
}

module.exports = { placementStatsByYear };
