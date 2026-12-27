const { predict } = require("../../services/prediction");
const { assessmentInput, assessmentExperience } = require("../../services/assessment");

exports.predictPlacement = async (req, res) => {
  const input = assessmentInput(req.body);
  if (!input) return res.status(400).json({ message: "Check the branch, scores, counts and skills." });
  const experience = assessmentExperience(req.body, input);
  if (!experience) return res.status(400).json({
    message: "Check the project and internship counts. Enter both company and role for each named internship.",
  });
  const student = req.student;
  try {
    const prediction = await predict({
      ...input, student_id: student.id,
      name: [student.personal.firstName, student.personal.lastName].join(" "),
    });
    prediction.source = "student";
    // Preserve independent faculty assessments when a student tries another scenario.
    const assessed = Number.isFinite(student.predictions?.placement_probability);
    if (!assessed || student.predictions.source === "student") {
      student.predictions = prediction;
      student.academic.cgpa = input.cgpa;
      student.academic.branch = input.branch;
      student.professional.skills = input.skills;
    }
    student.selfAssessment = { ...prediction, ...experience };
    await student.save();
    res.json({ success: true, prediction: student.selfAssessment, probability: prediction.placement_probability });
  } catch (error) {
    if (error.name === "VersionError") {
      return res.status(409).json({ message: "Your profile changed. Reload and try again." });
    }
    res.status(503).json({ message: "The prediction could not be saved. Your inputs are still here. Try again in a minute." });
  }
};
