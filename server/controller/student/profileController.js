const { Student } = require("../../models/Student");
const { uploadStudentFile, removeStudentFiles, signStudentFiles } = require("../../services/storage");

exports.getStudentProfile = async (req, res) => {
  try {
    const student = await Student.findById(req.student._id)
      .select("-auth.password -auth.loginHistory")
      .populate("academic.university", "name location degreePrograms");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const { auth, ...studentData } = student.toObject();
    await signStudentFiles(studentData);
    res.set("Cache-Control", "private, no-store");
    const profileData = {
      ...studentData,
      profileStatus: {
        isComplete: auth.isProfileComplete,
        status: auth.status,
        registeredAt: auth.registeredAt,
      },
    };

    res.status(200).json({
      success: true,
      data: profileData,
    });
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching profile",
      error: error.message,
    });
  }
};

const fileFields = {
  photograph: "personal.photograph",
  resume: "social.resume",
  aadharDocument: "documents.aadhar.document.fileUrl",
  panDocument: "documents.pan.document.fileUrl",
};

exports.updateStudentProfile = async (req, res) => {
  const student = req.student;
  const replacements = [];
  const obsolete = [];
  try {
    const data = JSON.parse(req.body.profileData);
    // Keep the login email, university, role, offers and stored file paths server-controlled.
    const fields = {
      personal: ["firstName", "lastName", "phoneNumber", "personalEmail", "gender", "religion",
        "caste", "dateOfBirth", "address"],
      academic: ["rollNumber", "collegeName", "degreeProgram", "branch", "section", "cgpa",
        "backlogs", "graduationYear", "tenth", "twelfth", "entranceExams"],
      professional: ["experience", "skills", "certifications"],
      family: ["father", "mother", "annualIncome"],
      social: ["linkedin", "github", "extracurricular"],
    };
    for (const [section, keys] of Object.entries(fields)) {
      for (const key of keys) {
        const value = data[section]?.[key];
        if (value !== undefined) student.set(section + "." + key, value);
      }
    }
    for (const kind of ["aadhar", "pan"]) {
      const number = data.documents?.[kind]?.number;
      if (number) student.set("documents." + kind + ".number", number);
    }
    for (const [field, path] of Object.entries(fileFields)) {
      const file = req.files?.[field]?.[0];
      if (!file) continue;
      const key = await uploadStudentFile(student._id, file);
      replacements.push(key);
      obsolete.push(student.get(path));
      if (path.endsWith(".fileUrl")) {
        student.set(path.replace(".fileUrl", ""), { fileUrl: key, fileName: file.originalname, uploadedAt: new Date() });
      } else {
        student.set(path, key);
      }
    }
    student.auth.isProfileComplete = true;
    await student.save();
  } catch (error) {
    await removeStudentFiles(student._id, replacements);
    const invalid = error instanceof SyntaxError || error.name === "ValidationError";
    const conflict = error.code === 11000 || error.name === "VersionError";
    return res.status(conflict ? 409 : invalid ? 400 : 500).json({
      message: conflict ? "Profile changed or duplicate roll number. Refresh and retry." : "Profile update failed.",
    });
  }
  await removeStudentFiles(student._id, obsolete);
  const { personal, academic, professional, family, social } = student;
  res.json({ success: true, message: "Profile updated successfully", student: {
    personal, academic, professional, family, social,
  } });
};
