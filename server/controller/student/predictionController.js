const { predict } = require("../../services/prediction");
const { Student } = require("../../models/Student");

const predictPlacement = async (req, res) => {
  try {
    const studentId = req.student._id;
    
    // Get payload data from request, or fallback to database if possible
    const {
      cgpa,
      avg_test_score,
      technical_score,
      aptitude_score,
      num_projects,
      num_internships,
      branch,
      skills
    } = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const name = `${student.personal?.firstName || ""} ${student.personal?.lastName || ""}`.trim();
    const finalBranch = branch || student.academic?.branch || "Computer Science";
    const finalSkills = skills && skills.length > 0 ? skills : (student.professional?.skills || []);

    // Prepare payload for FastAPI
    const payload = {
      student_id: studentId.toString(),
      name: name,
      branch: finalBranch,
      cgpa: Number(cgpa || student.academic?.cgpa || 0),
      avg_test_score: Number(avg_test_score || 0),
      technical_score: Number(technical_score || 0),
      aptitude_score: Number(aptitude_score || 0),
      num_projects: Number(num_projects || 0),
      num_internships: Number(num_internships || 0),
      skills: finalSkills
    };

    const newPredictionData = await predict(payload);

    student.predictions = newPredictionData;
    await student.save();

    res.status(200).json({
      success: true,
      message: "Prediction successful and saved.",
      prediction: newPredictionData,
      probability: newPredictionData.placement_probability
    });

  } catch (error) {
    console.error("Error in AI prediction:", error.message);
    res.status(500).json({ 
      success: false, 
      message: "Failed to generate prediction. Please retry in a minute."
    });
  }
};

module.exports = {
  predictPlacement
};
