const test = require("node:test");
const assert = require("node:assert/strict");

// Import the storage adapter with local placeholders. These tests never request a signed URL.
process.env.SUPABASE_URL = "http://127.0.0.1:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY = "unused";
const account = require("../controller/shared/accountController");
const { Student } = require("../models/Student");
const Admin = require("../models/Admin");
const Faculty = require("../models/Faculty");

function response() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; },
  };
}

for (const [area, Model, fields] of [
  ["admin", Admin, { name: "Campus Admin" }],
  ["faculty", Faculty, { name: "Campus Head", phoneNumber: "0000000001" }],
  ["student", Student, { firstName: "Campus", lastName: "Student", phoneNumber: "0000000002" }],
]) {
  test(area + " can select or reset only their own gallery avatar", async t => {
    const req = { [area]: { _id: "self" } };
    const changes = t.mock.method(Model, "updateOne", async () => ({ matchedCount: 1 }));
    for (const body of [undefined, {}, { avatarId: 4, id: "other" }, { avatarId: 3, role: "Admin" },
      ...[-1, 74, 2.5, "0", false, [], { id: 1 }, "https://example.org/x"].map(avatarId => ({ avatarId }))]) {
      const res = response();
      await account.updateAvatar({ ...req, body }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(changes.mock.callCount(), 0);
    for (const avatarId of [0, 49, 50, 73, null]) {
      const res = response();
      await account.updateAvatar({ ...req, body: { avatarId } }, res);
      assert.deepEqual(res.body, { avatarId });
      const update = avatarId === null ? { $unset: { avatarId: 1 } } : { $set: { avatarId } };
      assert.deepEqual(changes.mock.calls.at(-1).arguments, [{ _id: "self" }, update, { runValidators: true }]);
    }
  });

  test(area + " profile accepts only own editable fields", async t => {
    const req = { [area]: { _id: "self", role: area }, body: fields };
    const changes = t.mock.method(Model, "updateOne", async () => ({ matchedCount: 1 }));
    t.mock.method(Model, "findById", id => {
      assert.equal(id, "self");
      const user = area === "student"
        ? { personal: fields, academic: {}, auth: { password: "private" } }
        : { ...fields, password: "private" };
      return { select: () => ({ lean: async () => user }) };
    });
    for (const key of ["id", "email", "role", "university", "password"]) {
      const res = response();
      await account.updateProfile({ ...req, body: { ...fields, [key]: "other" } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(changes.mock.callCount(), 0);
    const res = response();
    await account.updateProfile(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.id, "self");
    assert.equal(res.body.name, fields.name || "Campus Student");
    assert.ok(!JSON.stringify(res.body).includes("private"));
    const prefix = area === "student" ? "personal." : "";
    const expected = Object.fromEntries(Object.entries(fields).map(([k, v]) => [prefix + k, v]));
    assert.deepEqual(changes.mock.calls[0].arguments, [
      { _id: "self" }, { $set: expected }, { runValidators: true },
    ]);
  });
}

test("reject missing current password and invalid new password lengths before lookup", async () => {
  for (const body of [
    { newPassword: "a".repeat(12) },
    { currentPassword: "old", newPassword: "a".repeat(11) },
    { currentPassword: "old", newPassword: "é".repeat(37) },
  ]) {
    const res = response();
    await account.changePassword({ admin: { _id: "self" }, body }, res);
    assert.equal(res.statusCode, 400);
  }
});
