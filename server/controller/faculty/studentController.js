const { directoryStudent, directoryPage } = require("../../services/studentDirectory");
const { ranges, featureFilters } = require("../../services/assessment");
const Faculty = require("../../models/Faculty");
const { Student } = require("../../models/Student");
const { predict } = require("../../services/prediction");
const University = require("../../models/University");
const { sendBulkNotification } = require("../../services/emailService");

exports.getFilteredData = async (req, res) => {
  try {
    const query = {
      "academic.university": req.faculty.university,
      "auth.isDeactivated": false,
    };

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    //sorting
    let sortOptions = {};
    if (req.query.sortBy && req.query.sortOrder) {
      // Map frontend column keys to MongoDB paths
      const sortFieldMappings = {
        fullName: "personal.firstName",
        rollNumber: "academic.rollNumber",
        collegeEmail: "personal.collegeEmail",
        personalEmail: "personal.personalEmail",
        dateOfBirth: "personal.dateOfBirth",
        degreeProgram: "academic.degreeProgram",
        branch: "academic.branch",
        cgpa: "academic.cgpa",
        backlogs: "academic.backlogs",
        graduationYear: "academic.graduationYear",
        tenthPercentage: "academic.tenth.percentage",
        twelfthPercentage: "academic.twelfth.percentage",
        aadharNumber: "documents.aadhar.number",
        panNumber: "documents.pan.number",
        fatherName: "family.father.name",
        fatherContact: "family.father.contact",
        motherName: "family.mother.name",
        motherContact: "family.mother.contact",
        linkedin: "social.linkedin",
        github: "social.github",
        skills: "professional.skills",
        source: "predictions.source",
      };

      const sortField = Object.hasOwn(ranges, req.query.sortBy)
        ? ranges[req.query.sortBy][0] : sortFieldMappings[req.query.sortBy];
      if (typeof sortField !== "string") return res.status(400).json({ message: "Unknown sort column." });

      if (req.query.sortOrder === "asc" || req.query.sortOrder === "desc") {
        sortOptions[sortField] = req.query.sortOrder === "asc" ? 1 : -1;

        // Special handling for fullName sorting
        if (req.query.sortBy === "fullName") {
          sortOptions = {
            "personal.firstName": req.query.sortOrder === "asc" ? 1 : -1,
            "personal.lastName": req.query.sortOrder === "asc" ? 1 : -1,
          };
        }
      }
    }

    // Filters
    if (req.query.degreeProgram) {
      const programs = Array.isArray(req.query.degreeProgram)
        ? req.query.degreeProgram
        : [req.query.degreeProgram];
      query["academic.degreeProgram"] = { $in: programs };
    }

    if (req.query.branch) {
      const branches = Array.isArray(req.query.branch)
        ? req.query.branch
        : [req.query.branch];
      query["academic.branch"] = { $in: branches };
    }

    const features = featureFilters(req.query);
    if (!features) return res.status(400).json({ message: "Check feature ranges and selected values." });
    Object.assign(query, features);

    if (req.query.isPlaced !== undefined) {
      query["placement.isPlaced"] = req.query.isPlaced === "true";
    }

    // Select fields based on requested columns
    let selection = "";
    if (req.query.columns) {
      const columns = req.query.columns.split(",");
      selection = columns.filter(key => /^(personal|academic|professional|family|social|documents|predictions|placement)(\.\w+)*$/.test(key)).join(" ");
    }

    // Execute query with pagination and get total count
    const [students, totalCount, summary] = await Promise.all([
      directoryPage(Student, query, selection
        ? Object.fromEntries(["avatarId", "isSample", ...selection.split(" ")].map(key => [key, 1]))
        : { "auth.password": 0, "auth.loginHistory": 0 }, sortOptions, skip, limit),
      Student.countDocuments(query),
      Student.aggregate([
        { $match: query },
        { $group: { _id: null, cgpa: { $avg: "$academic.cgpa" },
          score: { $avg: "$predictions.placement_probability" },
          assessed: { $sum: { $cond: [{ $isNumber: "$predictions.placement_probability" }, 1, 0] } },
          placed: { $sum: { $cond: ["$placement.isPlaced", 1, 0] } },
        } },
      ]),
    ]);
    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    // Send response
    res.status(200).json({
      status: "success",
      data: {
        students,
        summary: summary[0] || {},
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNextPage,
          hasPrevPage,
          limit,
        },
      },
    });
  } catch (error) {
    console.error("Error in getFilteredData:", error);
    res.status(500).json({
      status: "error",
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.getDegreePrograms = async (req, res) => {
  try {
    const university = await University.findById(req.faculty.university)
      .select("degreePrograms")
      .lean();

    res.status(200).json({
      status: "success",
      data: university.degreePrograms,
    });
  } catch (error) {
    console.error("Error in getDegreePrograms:", error);
    res.status(500).json({
      status: "error",
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.updateMarksAndPredict = async (req, res) => {
  try {
    const { id } = req.params; // Student ID
    const {
      cgpa,
      avg_test_score,
      technical_score,
      aptitude_score,
      num_projects,
      num_internships,
      skills
    } = req.body;

    const student = await Student.findOne({ 
      _id: id,
      "academic.university": req.faculty.university,
      "auth.isDeactivated": false
    });

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found or unauthorized." });
    }

    const name = `${student.personal?.firstName || ""} ${student.personal?.lastName || ""}`.trim();
    const finalBranch = student.academic?.branch || "Computer Science";
    const finalSkills = skills && Array.isArray(skills) && skills.length > 0 ? skills : (student.professional?.skills || []);
    const finalCgpa = Number(cgpa || student.academic?.cgpa || 0);

    const payload = {
      student_id: id.toString(),
      name: name,
      branch: finalBranch,
      cgpa: finalCgpa,
      avg_test_score: Number(avg_test_score || 0),
      technical_score: Number(technical_score || 0),
      aptitude_score: Number(aptitude_score || 0),
      num_projects: Number(num_projects || 0),
      num_internships: Number(num_internships || 0),
      skills: finalSkills
    };

    const newPredictionData = await predict(payload);

    student.predictions = { ...newPredictionData, source: "faculty" };
    await student.save();

    res.status(200).json({
      status: "success",
      message: "Marks updated and prediction successful.",
      data: newPredictionData
    });

  } catch (error) {
    console.error("Error in AI prediction via Faculty:", error.message);
    res.status(500).json({ 
      status: "error", 
      message: "Failed to generate prediction. Please retry in a minute."
    });
  }
};

exports.getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findOne({ 
      _id: id,
      "academic.university": req.faculty.university
    }).select("-auth.password -auth.loginHistory").lean();
    
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    
    res.status(200).json({ success: true, data: directoryStudent(student) });
  } catch (error) {
    console.error("Error fetching student:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
