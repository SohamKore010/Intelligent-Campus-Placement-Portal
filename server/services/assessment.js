const branchCodes = require("../data/branchCodes.json");

const features = {
  cgpa: ["academic.cgpa", 10],
  avg_test_score: ["predictions.avg_test_score", 100],
  technical_score: ["predictions.technical_score", 100],
  aptitude_score: ["predictions.aptitude_score", 100],
  num_projects: ["predictions.num_projects", 100, true],
  num_internships: ["predictions.num_internships", 100, true],
};
const ranges = {
  ...features,
  probability: ["predictions.placement_probability", 100],
  backlogs: ["academic.backlogs", 100, true],
  tenth: ["academic.tenth.percentage", 100],
  twelfth: ["academic.twelfth.percentage", 100],
};

function number(value, max, integer) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= max &&
    (!integer || Number.isInteger(parsed)) ? parsed : null;
}

function assessmentInput(body) {
  if (!body || typeof body !== "object") return null;
  const payload = {};
  for (const [key, [, max, integer]] of Object.entries(features)) {
    const value = number(body[key], max, integer);
    if (value === null) return null;
    payload[key] = value;
  }
  const branch = typeof body.branch === "string" ? body.branch.trim() : "";
  if (!Object.hasOwn(branchCodes, branch) && !Object.values(branchCodes).includes(branch)) return null;
  if (!Array.isArray(body.skills) || body.skills.length > 30 ||
    body.skills.some(s => typeof s !== "string" || !s.trim() || s.length > 60)) return null;
  return { ...payload, branch, skills: [...new Set(body.skills.map(s => s.trim()))] };
}

// Descriptive details belong to the student's saved assessment, outside the ML payload.
function assessmentExperience(body, input) {
  const { projectNames = [], internships = [] } = body;
  if (!Array.isArray(projectNames) || projectNames.length > input.num_projects ||
      !Array.isArray(internships) || internships.length > input.num_internships) return null;
  const valid = text => typeof text === "string" && text.length <= 120;
  if (!projectNames.every(valid) || internships.some(item =>
    !valid(item?.company) || !valid(item?.role) || Boolean(item.company.trim()) !== Boolean(item.role.trim())
  )) return null;
  return {
    projectNames: projectNames.map(name => name.trim()),
    internships: internships.map(({ company, role }) => ({ company: company.trim(), role: role.trim() })),
  };
}

function featureFilters(params) {
  const query = {};
  for (const [key, [path, max, integer]] of Object.entries(ranges)) {
    const bounds = {};
    for (const [suffix, op] of [["Min", "$gte"], ["Max", "$lte"]]) {
      const raw = params[key + suffix];
      if (raw === undefined || raw === "") continue;
      const value = number(raw, max, integer);
      if (value === null) return null;
      bounds[op] = key === "probability" ? value / 100 : value;
    }
    if (bounds.$gte > bounds.$lte) return null;
    if (Object.keys(bounds).length) query[path] = bounds;
  }
  if (params.ageMin || params.ageMax) {
    const today = new Date();
    const min = number(params.ageMin || 0, 100, true);
    const max = number(params.ageMax || 100, 100, true);
    if (min === null || max === null || min > max) return null;
    const birthday = years => new Date(today.getFullYear() - years, today.getMonth(), today.getDate() + 1);
    // Everyone who turned the maximum age within the last year remains eligible.
    query["personal.dateOfBirth"] = { $gte: birthday(max + 1), $lt: birthday(min) };
  }
  if (params.skills) {
    if (typeof params.skills !== "string" || params.skills.length > 300) return null;
    const terms = params.skills.split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
    if (!terms.length || terms.length > 15) return null;
    const skills = { $setUnion: [{ $ifNull: ["$professional.skills", []] }, { $ifNull: ["$predictions.skills", []] }] };
    query.$expr = { $setIsSubset: [{ $literal: terms }, {
      $map: { input: skills, as: "skill", in: { $toLower: "$$skill" } },
    }] };
  }
  if (params.section) {
    if (typeof params.section !== "string") return null;
    query["academic.section"] = params.section;
  }
  if (params.graduationYear) {
    const year = number(params.graduationYear, 2100, true);
    if (!year || year < 1900) return null;
    query["academic.graduationYear"] = year;
  }
  return query;
}

module.exports = { assessmentInput, assessmentExperience, featureFilters, ranges };
