const { placementStatsByYear } = require("../../services/placementStats");
const Faculty = require("../../models/Faculty");
const University = require("../../models/University");
const { Student } = require("../../models/Student");

exports.dashboard = async (req, res) => {
  try {
    const facultyId = req.faculty._id;

    const faculty = await Faculty.findById(facultyId)
      .populate("university", "name")
      .lean();

    if (!faculty) {
      return res.status(404).json({ message: "Faculty not found" });
    }

    const universityId = faculty.university._id;

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();

    const batchYear = month < 6 ? year : year + 1;
    const students = await Student.find({ "academic.university": universityId })
      .select("isSample academic.graduationYear academic.backlogs academic.cgpa placement.offers.ctc")
      .lean();
    const placementStats = placementStatsByYear(students);
    const batch = placementStats[batchYear];
    const totalEligibleStudents = students.filter(({ academic }) =>
      academic.graduationYear === batchYear && academic.backlogs === 0 && academic.cgpa > 6
    ).length;

    // Fetch university details
    const university = await University.findById(universityId)
      .select("name email website address logo")
      .lean();

    return res.status(200).json({
      university,
      faculty,
      samples: students.filter(student => student.isSample).length,
      studentInsights: {
        totalEligibleStudents,
        totalPlacedStudents: batch?.placedStudents ?? 0,
        highestPackage: batch?.highestPackage ?? 0,
        averagePackage: batch?.averagePackage ?? 0,
      },
      placementStats,
      academicYear: batchYear,
    });
  } catch (error) {
    console.error("Dashboard Error:", error);
    return res.status(500).json({
      message: "Error fetching dashboard data",
      error: error.message,
    });
  }
};
