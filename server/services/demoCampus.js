const mongoose = require("mongoose");
const University = require("../models/University");
const { Student } = require("../models/Student");
const { sampleCohort, branches, recruiters } = require("./sampleCohort");

// This installation's dedicated demo tenant. Never select another campus by user input.
const campusId = "6b2756b4e065285c59193c28";
const campus = { _id: campusId, name: "Demo University" };
const degree = "Bachelor of Engineering";

async function seedDemoCampus() {
  if (mongoose.connection.name !== "placement_demo") return;
  const pending = { ...campus, sampleLoadedAt: { $exists: false } };
  if (!(await University.exists(pending))) return;
  const now = new Date();
  const batch = now.getUTCFullYear() + Number(now.getUTCMonth() >= 6);
  const rows = sampleCohort(batch);
  const companies = recruiters.map(([name, role, salary]) => ({
    company: { name, logo: "/sample-employer.svg" },
    opportunities: [{ role, package: String(salary), students: [] }],
  }));
  const students = rows.map(row => {
    const _id = new mongoose.Types.ObjectId();
    const offers = row.offers.map(index => {
      const [company, role, ctc] = recruiters[index];
      companies[index].opportunities[0].students.push({ studentId: _id });
      return { company, role, ctc };
    });
    // Model a recent import of the current batch and earlier admissions of alumni.
    const registeredAt = new Date(now);
    registeredAt.setUTCFullYear(registeredAt.getUTCFullYear() - (batch - row.graduationYear));
    registeredAt.setUTCDate(registeredAt.getUTCDate() - (Number(row.serial) * 83 % 175));
    return {
      _id, isSample: true,
      personal: {
        firstName: row.firstName, lastName: row.lastName, phoneNumber: "Demo-" + row.serial,
        collegeEmail: "sample" + row.serial + "@students.invalid",
        address: { current: { city: row.city, state: row.state, country: "India" } },
      },
      academic: {
        university: campusId, collegeName: campus.name, rollNumber: "sample-" + row.serial,
        degreeProgram: degree, branch: row.branch, section: row.section,
        graduationYear: row.graduationYear, cgpa: row.cgpa, backlogs: row.backlogs,
      },
      professional: { skills: row.skills },
      placement: { isPlaced: offers.length > 0, offers },
      // Analytics rows have no password. Login also explicitly excludes these records.
      auth: { registeredAt, status: "inactive", isProfileComplete: true },
    };
  });
  // Claim the campus and insert the entire cohort atomically, including its reverse references.
  await mongoose.connection.transaction(async session => {
    const university = await University.findOneAndUpdate(pending, { $set: { sampleLoadedAt: now } },
      { new: true, session });
    if (!university) return;
    let program = university.degreePrograms.find(p => p.programName === degree);
    if (!program) {
      university.degreePrograms.push({ programName: degree });
      program = university.degreePrograms.at(-1);
    }
    for (const [name] of branches) {
      const existing = program.branches.find(b => b.name === name);
      if (existing) existing.sections.addToSet("A", "B");
      else program.branches.push({ name, sections: ["A", "B"] });
    }
    await Student.insertMany(students, { session, ordered: true, limit: 30 });
    university.students.push(...students.map(s => s._id));
    university.placement.push(...companies);
    await university.save({ session });
  });
}

async function demoSummary(req, res) {
  try {
    const rows = await Student.aggregate([
      { $match: { isSample: true, "academic.university": new mongoose.Types.ObjectId(campusId) } },
      { $group: {
        _id: { year: "$academic.graduationYear", branch: "$academic.branch" },
        students: { $sum: 1 },
        placed: { $sum: { $cond: [{ $gt: [{ $size: "$placement.offers" }, 0] }, 1, 0] } },
        offers: { $sum: { $size: "$placement.offers" } },
        totalCtc: { $sum: { $sum: "$placement.offers.ctc" } },
      } },
      { $project: { _id: 0, year: "$_id.year", branch: "$_id.branch",
        students: 1, placed: 1, offers: 1, totalCtc: 1 } },
      { $sort: { year: 1, branch: 1 } },
    ]);
    res.set("Cache-Control", "public, max-age=120").json({ rows });
  } catch {
    res.status(503).json({ message: "Demo statistics are temporarily unavailable." });
  }
}

function isDemoSignup(student) {
  return student.auth.emailVerified === false && String(student.academic.university) === campusId;
}

module.exports = { campus, seedDemoCampus, demoSummary, isDemoSignup };
