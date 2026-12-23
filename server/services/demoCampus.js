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

// Only fill untouched, non-login sample rows whose original inputs still match.
async function seedDemoAssessments() {
  if (mongoose.connection.name !== "placement_demo" || !(await University.exists(campus))) return;
  const eligible = {
    "academic.university": campusId, isSample: true, "auth.status": "inactive",
    "auth.password": { $exists: false }, selfAssessment: { $exists: false },
    "predictions.skills.0": { $exists: false }, "predictions.company_probabilities.0": { $exists: false },
  };
  for (const key of ["source", "student_id", "name", "branch", "cgpa", "avg_test_score", "technical_score",
    "aptitude_score", "num_projects", "num_internships", "placement_probability", "company", "salary"]) {
    eligible["predictions." + key] = { $exists: false };
  }
  const rows = await Student.find(eligible).select("academic.rollNumber").lean();
  if (!rows.length) return;
  const scores = require("../data/demoAssessments.json");
  // The base year affects only graduation dates, which are not model inputs.
  const originals = new Map(sampleCohort(2027).map(row => ["sample-" + row.serial, row]));
  const updates = [];
  for (const student of rows) {
    const roll = student.academic.rollNumber;
    const row = originals.get(roll);
    if (!row) continue;
    const { company_probabilities, ...score } = scores[row.serial];
    updates.push({ updateOne: {
      filter: { ...eligible, _id: student._id, "academic.rollNumber": roll,
        "personal.collegeEmail": "sample" + row.serial + "@students.invalid",
        "academic.cgpa": row.cgpa, "academic.branch": row.branch, "professional.skills": row.skills },
      update: { $set: { predictions: {
        ...score, source: "demo", student_id: String(student._id), name: row.firstName + " " + row.lastName,
        cgpa: row.cgpa, branch: row.branch, skills: row.skills,
        company_probabilities: Object.entries(company_probabilities).map(([company, probability]) => ({ company, probability })),
      } }, $inc: { __v: 1 } },
      timestamps: false,
    } });
  }
  if (updates.length) await mongoose.connection.transaction(async session => {
    await Student.bulkWrite(updates, { session, ordered: true, timestamps: false });
  });
}

async function demoSummary(req, res) {
  try {
    const rows = await Student.aggregate([
      { $match: { isSample: true, "academic.university": new mongoose.Types.ObjectId(campusId) } },
      { $group: {
        _id: { year: "$academic.graduationYear", branch: "$academic.branch" },
        students: { $sum: 1 },
        assessed: { $sum: { $cond: [{ $isNumber: "$predictions.placement_probability" }, 1, 0] } },
        scoreTotal: { $sum: "$predictions.placement_probability" },
        placed: { $sum: { $cond: [{ $gt: [{ $size: "$placement.offers" }, 0] }, 1, 0] } },
        offers: { $sum: { $size: "$placement.offers" } },
        totalCtc: { $sum: { $sum: "$placement.offers.ctc" } },
      } },
      { $project: { _id: 0, year: "$_id.year", branch: "$_id.branch",
        students: 1, assessed: 1, scoreTotal: 1, placed: 1, offers: 1, totalCtc: 1 } },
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

module.exports = { campus, seedDemoCampus, seedDemoAssessments, demoSummary, isDemoSignup };
