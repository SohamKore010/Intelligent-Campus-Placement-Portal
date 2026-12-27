const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("../../models/Admin");
const Faculty = require("../../models/Faculty");
const { Student } = require("../../models/Student");
const University = require("../../models/University");
const Token = require("../../models/Token");
const { signStudentFiles } = require("../../services/storage");

// Only the authenticated principal determines the collection and document.
function owner(req) {
  if (req.admin) return { Model: Admin, id: req.admin._id, role: req.admin.role };
  if (req.faculty) return { Model: Faculty, id: req.faculty._id, role: req.faculty.role };
  return { Model: Student, id: req.student._id, role: "Student" };
}

async function profile(req, res) {
  const { Model, id, role } = owner(req);
  const user = await Model.findById(id).select(Model === Student
    ? "avatarId personal.firstName personal.lastName personal.collegeEmail personal.phoneNumber personal.photograph academic.university academic.collegeName academic.rollNumber academic.branch academic.degreeProgram academic.graduationYear auth.registeredAt auth.lastLogin"
    : "avatarId name email phoneNumber university registerTimestamp loginTimestamps").lean();
  if (!user) return res.sendStatus(401);

  const campus = user.academic?.university || user.university;
  const university = campus ? await University.findById(campus).select("name").lean() : null;
  if (Model === Student) {
    const { personal, academic, auth } = user;
    if (personal.photograph) {
      try {
        await signStudentFiles(user);
      } catch {
        // A storage outage should not prevent viewing or editing account details.
        delete personal.photograph;
      }
    }
    return res.json({
      id, role, avatarId: user.avatarId ?? null, name: personal.firstName + " " + personal.lastName,
      firstName: personal.firstName, lastName: personal.lastName,
      email: personal.collegeEmail, phoneNumber: personal.phoneNumber,
      photograph: personal.photograph?.startsWith("https://") ? personal.photograph : undefined,
      university: university?.name, collegeName: academic.collegeName,
      rollNumber: academic.rollNumber, branch: academic.branch,
      degree: academic.degreeProgram, graduationYear: academic.graduationYear,
      registered: auth.registeredAt, lastLogin: auth.lastLogin,
    });
  }
  res.json({
    id, role, avatarId: user.avatarId ?? null, name: user.name, email: user.email, phoneNumber: user.phoneNumber,
    university: university?.name, registered: user.registerTimestamp,
    lastLogin: user.loginTimestamps?.at(-1),
  });
}

function exactFields(body, fields) {
  return body && Object.keys(body).length === fields.length &&
    fields.every(key => typeof body[key] === "string");
}

async function updateProfile(req, res) {
  const { Model, id } = owner(req);
  const fields = Model === Student ? ["firstName", "lastName", "phoneNumber"]
    : Model === Faculty ? ["name", "phoneNumber"] : ["name"];
  if (!exactFields(req.body, fields)) {
    return res.status(400).json({ message: "Send only the editable profile fields." });
  }
  const changes = {};
  for (const field of fields) {
    const value = req.body[field].trim().replace(/\s+/g, " ");
    if (field === "phoneNumber") {
      if (!/^\d{10}$/.test(value)) return res.status(400).json({ message: "Enter a 10-digit phone number." });
    } else if (!value || value.length > (Model === Student ? 60 : 120)) {
      return res.status(400).json({ message: "Enter a valid name." });
    }
    changes[Model === Student ? "personal." + field : field] = value;
  }
  const result = await Model.updateOne({ _id: id }, { $set: changes }, { runValidators: true });
  if (!result.matchedCount) return res.sendStatus(401);
  return profile(req, res);
}

// 0–49 are the original illustrations, 50–73 the staff set. Null restores the default.
async function updateAvatar(req, res) {
  const { Model, id } = owner(req);
  const avatarId = req.body?.avatarId;
  if (!req.body || Object.keys(req.body).length !== 1 ||
      (avatarId !== null && (!Number.isInteger(avatarId) || avatarId < 0 || avatarId > 73))) {
    return res.status(400).json({ message: "Choose an avatar from the gallery." });
  }
  const change = avatarId === null ? { $unset: { avatarId: 1 } } : { $set: { avatarId } };
  const result = await Model.updateOne({ _id: id }, change, { runValidators: true });
  if (!result.matchedCount) return res.sendStatus(401);
  res.json({ avatarId });
}

async function changePassword(req, res) {
  if (!exactFields(req.body, ["currentPassword", "newPassword"])) {
    return res.status(400).json({ message: "Both passwords are required." });
  }
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || newPassword.trim().length < 12 || Buffer.byteLength(newPassword) > 72) {
    return res.status(400).json({ message: "Use at least 12 characters and at most 72 bytes for your new password." });
  }
  const { Model, id } = owner(req);
  const passwordPath = Model === Student ? "auth.password" : "password";
  const account = await Model.findById(id).select(passwordPath);
  const hash = account?.get(passwordPath);
  if (!hash || !await bcrypt.compare(currentPassword, hash)) {
    return res.status(400).json({ message: "The current password is incorrect." });
  }
  if (await bcrypt.compare(newPassword, hash)) {
    return res.status(400).json({ message: "Choose a different password." });
  }

  // Recheck the old hash in the transaction. Use each model's existing password hashing hook.
  const changed = await mongoose.connection.transaction(async session => {
    const current = await Model.findOne({ _id: id, [passwordPath]: hash }).session(session);
    if (!current) return false;
    current.set(passwordPath, newPassword);
    current.sessionVersion = (current.sessionVersion || 0) + 1;
    if (Model === Student) current.auth.lastPasswordChange = new Date();
    if (Model === Faculty) current.lastPasswordChange = new Date();
    await current.save({ session });
    await Token.deleteMany({ userId: String(id) }, { session });
    return true;
  });
  if (!changed) return res.status(409).json({ message: "Your password changed. Please sign in again." });
  res.json({ message: "Password changed. Sign in with your new password." });
}

module.exports = { profile, updateProfile, updateAvatar, changePassword };
