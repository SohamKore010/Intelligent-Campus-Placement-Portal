const test = require("node:test");
const assert = require("node:assert/strict");
const { campuses } = require("../services/demoCampuses");
const { sampleCohort } = require("../services/sampleCohort");
const { directoryStudent } = require("../services/studentDirectory");

test("all imported records have distinct numeric rolls and campus aliases without changing stored fields", () => {
  const rolls = new Set();
  const emails = new Set();
  const cohort = sampleCohort(2027);
  let i = 0;
  for (const campus of campuses) {
    const domain = campus.name === "Savitribai Phule Pune University"
      ? "sppu.com" : campus.name.toLowerCase().replaceAll(" ", "") + ".com";
    for (let j = 0; j < campus.count; j++) {
      const { serial, firstName, lastName } = cohort[i++];
      const stored = {
        isSample: true,
        academic: { collegeName: campus.name, rollNumber: "sample-" + serial },
        personal: { firstName, lastName, collegeEmail: "sample" + serial + "@students.invalid" },
      };
      const { academic, personal } = directoryStudent(stored);
      assert.equal(academic.rollNumber, serial);
      assert.match(academic.rollNumber, /^\d+$/);
      assert.match(personal.collegeEmail, /^[a-z]+@[a-z]+\.com$/);
      assert.equal(personal.collegeEmail.split("@")[1], domain);
      if (serial === "0021") assert.equal(personal.collegeEmail, "akashkhan@sppu.com");
      assert.equal(stored.academic.rollNumber, "sample-" + serial);
      assert.equal(stored.personal.collegeEmail, "sample" + serial + "@students.invalid");
      rolls.add(academic.rollNumber);
      emails.add(personal.collegeEmail);
    }
  }
  assert.equal(rolls.size, 10000);
  assert.equal(emails.size, 10000);
});

test("a registered student's roll and email stay intact even if the roll has a sample prefix", () => {
  const student = {
    isSample: false,
    academic: { rollNumber: "sample-1234", collegeName: "Savitribai Phule Pune University" },
    personal: { firstName: "Test", lastName: "User", collegeEmail: "user@example.org" },
  };
  assert.equal(directoryStudent(student), student);
});

test("company listings that omit email do not gain a contact address", () => {
  const row = directoryStudent({ isSample: true, academic: { rollNumber: "sample-10000" } });
  assert.equal(row.academic.rollNumber, "10000");
  assert.equal(row.personal, undefined);
});
