const puneUniversity = "Savitribai Phule Pune University";
const puneDomain = "sppu.com";

// Only format read-only directory results. Authentication and mail use stored addresses.
function directoryStudent(student) {
  if (!student?.isSample) return student;
  const { personal, academic } = student;
  const rollNumber = academic?.rollNumber?.replace(/^sample-(\d+)$/, "$1");
  const display = { ...student, academic: { ...academic, rollNumber } };
  if (personal?.collegeEmail && personal.firstName && personal.lastName && academic?.collegeName) {
    const compact = text => text.replace(/[ .]/g, "").toLowerCase();
    const fullName = compact(personal.firstName + personal.lastName);
    const domain = academic.collegeName === puneUniversity ? puneDomain : compact(academic.collegeName) + ".com";
    display.personal = { ...personal, collegeEmail: fullName + "@" + domain };
  }
  return display;
}

// Match the displayed fields before server-side filtering, sorting and pagination.
function compactField(input) {
  return { $toLower: { $replaceAll: {
    input: { $replaceAll: { input, find: " ", replacement: "" } },
    find: ".", replacement: "",
  } } };
}
const email = { $cond: ["$isSample", { $concat: [
  compactField({ $concat: ["$personal.firstName", "$personal.lastName"] }),
  "@", { $cond: [
    { $eq: ["$academic.collegeName", puneUniversity] },
    puneDomain,
    { $concat: [compactField("$academic.collegeName"), ".com"] },
  ] },
] }, "$personal.collegeEmail"] };
const roll = { $cond: ["$isSample", { $replaceOne: {
  input: "$academic.rollNumber", find: "sample-", replacement: "",
} }, "$academic.rollNumber"] };

function directorySearch(search) {
  const text = { $concat: ["$personal.firstName", " ", "$personal.lastName", " ",
    { $ifNull: [email, ""] }, " ", { $ifNull: [roll, ""] }] };
  return { $gte: [{ $indexOfCP: [{ $toLower: text }, { $literal: search.trim().toLowerCase() }] }, 0] };
}

// Paginate in MongoDB. Compute aliases before sorting only when the sort needs them.
async function directoryPage(Student, match, projection, sorting, skip, limit) {
  const format = { $set: { "academic.rollNumber": roll, "personal.collegeEmail": email } };
  const page = [{ $sort: { ...sorting, _id: 1 } }, { $skip: skip }, { $limit: limit }];
  if (sorting["academic.rollNumber"] || sorting["personal.collegeEmail"]) page.unshift(format);
  else page.push(format);
  const query = Student.aggregate([{ $match: match }, ...page, { $project: projection }]);
  if (sorting["academic.rollNumber"]) query.collation({ locale: "en", numericOrdering: true });
  return query;
}

module.exports = { directoryStudent, directorySearch, directoryPage };
