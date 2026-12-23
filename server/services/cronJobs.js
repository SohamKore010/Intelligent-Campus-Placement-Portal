const cron = require("node-cron");
const mongoose = require("mongoose");
const { Student } = require("../models/Student");
const { sendProfileUpdateReminderMail } = require("./emailService");

const Reminder = mongoose.model("Reminder", new mongoose.Schema({
  _id: String,
  expiresAt: { type: Date, expires: 0 },
}));

// A sleeping service can catch up when it wakes later on the scheduled day.
async function sendDueReminders(date = new Date()) {
  const local = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const { year, month, day, hour } = Object.fromEntries(local.map(({ type, value }) => [type, value]));
  if (!["01", "15"].includes(day) || Number(hour) < 10) return;

  const students = Student.find({ isSample: { $ne: true }, "auth.emailVerified": { $ne: false }, "auth.status": "active", "auth.isDeactivated": false })
    .select("personal.collegeEmail personal.firstName").cursor();
  for await (const student of students) {
    const id = [year, month, day, student.id].join("-");
    const claim = await Reminder.updateOne({ _id: id }, {
      $setOnInsert: { expiresAt: new Date(date.getTime() + 48 * 3600000) },
    }, { upsert: true });
    if (!claim.upsertedCount) continue;
    const sent = await sendProfileUpdateReminderMail(student.personal.collegeEmail, student.personal.firstName);
    if (!sent) await Reminder.deleteOne({ _id: id });
  }
}

exports.sendDueReminders = sendDueReminders;
exports.scheduleProfileUpdateReminders = () => {
  const run = () => sendDueReminders().catch(() => console.error("Profile reminders failed"));
  cron.schedule("0 10 1,15 * *", run, { timezone: "Asia/Kolkata" });
  run();
};
