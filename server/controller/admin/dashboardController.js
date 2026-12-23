const Admin = require("../../models/Admin");
const University = require("../../models/University");
const Faculty = require("../../models/Faculty");
const { Student } = require("../../models/Student");

const timeZone = "Asia/Kolkata";

// Match the portal's calendar even when Render uses UTC.
function enrollmentMonths(now) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone, year: "numeric", month: "numeric",
  }).formatToParts(now);
  const { year, month } = Object.fromEntries(parts.map(p => [p.type, Number(p.value)]));
  return Array.from({ length: 6 }, (_, index) =>
    new Date(Date.UTC(year, month - 6 + index, 1)).toISOString().slice(0, 7)
  );
}

exports.dashboard = async (req, res) => {
  try {
    const admin = await Admin.findById(req.admin._id).select("name email role").lean();
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const months = enrollmentMonths(new Date());
    const [campuses, faculty, students, active, samples, registrations] = await Promise.all([
      University.aggregate([
        { $group: {
          _id: null,
          universities: { $sum: 1 },
          programs: { $sum: { $size: { $ifNull: ["$degreePrograms", []] } } },
        } },
      ]),
      Faculty.countDocuments(),
      Student.countDocuments(),
      Student.countDocuments({ "auth.status": "active", "auth.isDeactivated": { $ne: true } }),
      Student.countDocuments({ isSample: true }),
      Student.aggregate([
        { $project: { registered: { $ifNull: ["$auth.registeredAt", "$createdAt"] } } },
        { $match: { registered: { $gte: new Date(months[0] + "-01T00:00:00+05:30") } } },
        { $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$registered", timezone: timeZone } },
          count: { $sum: 1 },
        } },
      ]),
    ]);

    const counts = new Map(registrations.map(row => [row._id, row.count]));
    const enrollments = months.map(month => ({ month, count: counts.get(month) ?? 0 }));
    res.json({
      ...admin,
      samples,
      insights: {
        universities: campuses[0]?.universities ?? 0,
        students,
        degreePrograms: campuses[0]?.programs ?? 0,
        faculty,
        activeStudents: active,
        enrollmentsThisMonth: enrollments.at(-1).count,
      },
      enrollments,
    });
  } catch {
    console.error("Admin dashboard query failed");
    res.status(500).json({ message: "Unable to load dashboard totals." });
  }
};
