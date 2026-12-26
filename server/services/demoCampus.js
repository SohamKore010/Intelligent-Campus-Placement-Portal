const mongoose = require("mongoose");
const University = require("../models/University");
const { Student } = require("../models/Student");
const { sampleCohort, branches, recruiters } = require("./sampleCohort");

const { campuses } = require("./demoCampuses");
const [primary] = campuses;
const campusId = primary._id;
const originalName = "Demo University";
// Registration stays on the original tenant, including during a rolling deploy.
const campus = { _id: campusId, name: { $in: [originalName, primary.name] } };
const degree = "Bachelor of Engineering";
const batchSize = 400;

function newCampus({ _id, name }, now) {
  return {
    _id, name, demoImported: 0, sampleLoadedAt: now,
    email: "demo-" + _id + "@campuses.invalid",
    address: "Demo campus · Maharashtra, India",
    website: "https://intelligent-placement-portal.onrender.com/login/student",
    logo: "/demo-campus.svg",
    degreePrograms: [{ programName: degree, branches: branches.map(([name]) => ({ name, sections: ["A", "B"] })) }],
    placement: recruiters.map(([name, role, salary]) => ({
      company: { name, logo: "/sample-employer.svg" },
      opportunities: [{ role, package: String(salary), students: [] }],
    })),
  };
}

// Only expand this installation's original, previously seeded tenant. The
// checkpoint, new tenants and their initial program lists are committed together.
async function initialize(now) {
  await mongoose.connection.transaction(async session => {
    const previous = await University.findOne({ ...campus, name: originalName,
      sampleLoadedAt: { $exists: true }, demoImported: { $exists: false },
    }).select("_id").session(session);
    if (!previous) return;
    const originals = await Student.countDocuments({ "academic.university": campusId,
      isSample: true, "auth.status": "inactive", "auth.password": { $exists: false },
      "personal.collegeEmail": /^sample[0-9]{4}@students[.]invalid$/,
    }).session(session);
    const conflicts = await University.exists({ name: { $in: campuses.map(c => c.name) } }).session(session);
    if (originals !== 1000 || conflicts) throw new Error("Unexpected demo cohort");
    await University.updateOne({ _id: campusId }, { $set: { demoImported: originals } }, { session });
    await University.insertMany(campuses.slice(1).map(c => newCampus(c, now)), { session, ordered: true });
  });
}

function makeBatch(rows, school, scores, now, batch) {
  const links = recruiters.map(() => []);
  const students = rows.map(row => {
    const _id = new mongoose.Types.ObjectId();
    const offers = row.offers.map(index => {
      const [company, role, ctc] = recruiters[index];
      links[index].push({ studentId: _id });
      return { company, role, ctc };
    });
    const { company_probabilities, ...score } = scores[row.serial];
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
        university: school._id, collegeName: school.name, rollNumber: "sample-" + row.serial,
        degreeProgram: degree, branch: row.branch, section: row.section,
        graduationYear: row.graduationYear, cgpa: row.cgpa, backlogs: row.backlogs,
      },
      professional: { skills: row.skills },
      placement: { isPlaced: offers.length > 0, offers },
      predictions: {
        ...score, source: "demo", student_id: String(_id), name: row.firstName + " " + row.lastName,
        cgpa: row.cgpa, branch: row.branch, skills: row.skills,
        company_probabilities: Object.entries(company_probabilities).map(([company, probability]) => ({ company, probability })),
      },
      // Analytics rows have no password. Login also explicitly excludes these records.
      auth: { registeredAt, status: "inactive", isProfileComplete: true },
    };
  });
  return { students, links };
}

// A checkpoint and both directions of each relationship move atomically.
// A retried transaction or second instance can never append the same batch twice.
async function appendBatch(school, offset, students, links) {
  await mongoose.connection.transaction(async session => {
    const filter = { _id: school._id, demoImported: offset };
    const university = await University.findOne(filter).select("placement").session(session).lean();
    if (!university) return;
    const push = { students: { $each: students.map(s => s._id) } };
    for (const [index, studentLinks] of links.entries()) {
      if (!studentLinks.length) continue;
      const [name, role, packageAmount] = recruiters[index];
      const i = university.placement.findIndex(c => c.company.name === name);
      const j = university.placement[i]?.opportunities.findIndex(
        o => o.role === role && Number(o.package) === packageAmount);
      if (i < 0 || j < 0) throw new Error("Missing demo opportunity");
      push["placement." + i + ".opportunities." + j + ".students"] = { $each: studentLinks };
    }
    await Student.insertMany(students, { session, ordered: true, limit: 25 });
    const result = await University.updateOne(filter, {
      $push: push, $inc: { demoImported: students.length },
    }, { session });
    if (result.modifiedCount !== 1) throw new Error("Demo checkpoint changed");
  });
}

async function seedDemoCampus() {
  if (mongoose.connection.name !== "placement_demo") return;
  const root = await University.findOne({ ...campus, sampleLoadedAt: { $exists: true },
    demoExpandedAt: { $exists: false } }).select("demoImported sampleLoadedAt").lean();
  if (!root) return;
  const now = new Date();
  if (root.demoImported == null) await initialize(now);
  const date = root.sampleLoadedAt;
  const batch = date.getUTCFullYear() + Number(date.getUTCMonth() >= 6);
  const rows = sampleCohort(batch);
  const scores = require("../data/demoAssessments.json");
  let start = 0;
  for (const school of campuses) {
    const state = await University.findById(school._id).select("demoImported").lean();
    if (!Number.isInteger(state?.demoImported)) throw new Error("Missing demo checkpoint");
    for (let offset = state.demoImported; offset < school.count; offset += batchSize) {
      const slice = rows.slice(start + offset, start + Math.min(offset + batchSize, school.count));
      const { students, links } = makeBatch(slice, school, scores, now, batch);
      await appendBatch(school, offset, students, links);
    }
    start += school.count;
  }
  await mongoose.connection.transaction(async session => {
    const complete = await University.countDocuments({
      $or: campuses.map(c => ({ _id: c._id, demoImported: c.count })),
    }).session(session);
    if (complete !== campuses.length) throw new Error("Incomplete demo campus");
    const result = await University.updateOne({ _id: campusId, name: originalName },
      { $set: { name: primary.name, demoExpandedAt: new Date() } }, { session });
    if (!result.modifiedCount) return;
    await Student.updateMany({ "academic.university": campusId, isSample: true,
      "academic.collegeName": originalName, "auth.status": "inactive", "auth.password": { $exists: false },
    }, { $set: { "academic.collegeName": primary.name } }, { session, timestamps: false });
  });
}

async function demoSummary(req, res) {
  try {
    const rows = await Student.aggregate([
      { $match: { isSample: true, "academic.university": { $in: campuses.map(c => new mongoose.Types.ObjectId(c._id)) } } },
      { $group: {
        _id: { university: "$academic.university", year: "$academic.graduationYear", branch: "$academic.branch" },
        students: { $sum: 1 },
        assessed: { $sum: { $cond: [{ $isNumber: "$predictions.placement_probability" }, 1, 0] } },
        scoreTotal: { $sum: "$predictions.placement_probability" },
        placed: { $sum: { $cond: [{ $gt: [{ $size: "$placement.offers" }, 0] }, 1, 0] } },
        offers: { $sum: { $size: "$placement.offers" } },
        totalCtc: { $sum: { $sum: "$placement.offers.ctc" } },
      } },
      { $project: { _id: 0, university: "$_id.university", year: "$_id.year", branch: "$_id.branch",
        students: 1, assessed: 1, scoreTotal: 1, placed: 1, offers: 1, totalCtc: 1 } },
      { $sort: { university: 1, year: 1, branch: 1 } },
    ]);
    const labels = new Map(campuses.map(c => [c._id, c.name]));
    for (const row of rows) row.university = labels.get(String(row.university));
    res.set("Cache-Control", "public, max-age=120").json({ rows });
  } catch {
    res.status(503).json({ message: "Demo statistics are temporarily unavailable." });
  }
}

function isDemoSignup(student) {
  return student.auth.emailVerified === false && String(student.academic.university) === campusId;
}

module.exports = { campus, seedDemoCampus, demoSummary, isDemoSignup };
