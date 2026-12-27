const { campuses } = require("../../services/demoCampuses");
const { campus, isDemoSignup } = require("../../services/demoCampus");
const { Student } = require("../../models/Student");
const University = require("../../models/University");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// Student self-registration is confined to the demo campus. The typed name is display-only.
exports.createStudentAccount = async (req, res) => {
  const clean = value => typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  const email = normalizeEmail(req.body.email);
  const { password, universityId } = req.body;
  const firstName = clean(req.body.firstName);
  const lastName = clean(req.body.lastName);
  const collegeName = clean(req.body.universityName) || (universityId === campus._id ? campuses[0].name : "");
  const phoneNumber = clean(req.body.phoneNumber);

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.endsWith(".invalid")) {
    return res.status(400).json({ message: "Invalid email" });
  }
  if (universityId && universityId !== campus._id) {
    return res.status(400).json({ message: "Self-registration is limited to the demo campus." });
  }
  if (!firstName || !lastName || firstName.length > 60 || lastName.length > 60 ||
      collegeName.length < 3 || collegeName.length > 100 || !/^\d{10}$/.test(phoneNumber)) {
    return res.status(400).json({ message: "Check your name, university and 10-digit phone number." });
  }
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72 ||
      !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9\s]/.test(password)) {
    return res.status(400).json({ message: "Use 8–72 bytes with uppercase, lowercase, number and symbol." });
  }
  try {
    const student = new Student({
      personal: { firstName, lastName, phoneNumber, collegeEmail: email },
      academic: { university: campus._id, collegeName },
      auth: { password, emailVerified: false, isProfileComplete: false },
    });
    await mongoose.connection.transaction(async session => {
      const result = await University.updateOne(campus,
        { $addToSet: { students: student._id } }, { session });
      if (!result.matchedCount) throw new Error("Campus unavailable");
      await student.save({ session });
    });
    res.status(201).json({ success: true, message: "Student account created. Sign in with your password." });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered. Sign in instead." });
    }
    res.status(503).json({ message: "Registration unavailable. Please try again later." });
  }
};

exports.loginStudent = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const student = await Student.findOne({
      "personal.collegeEmail": email,
      isSample: { $ne: true },
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    if (student.auth.status !== "active" || student.auth.isDeactivated) {
      return res.status(401).json({
        success: false,
        message: "Account is not active. Please contact administrator.",
      });
    }

    const isMatch = await bcrypt.compare(password, student.auth.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign(
      {
        id: student._id, sessionVersion: student.sessionVersion,
        role: student.auth.role,
        email: student.personal.collegeEmail,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    await student.recordLogin();
    let url;
    if (!student.auth.isProfileComplete && !isDemoSignup(student)) {
      url = "/student/complete-profile";
    } else {
      url = "/student/dashboard";
    }

    res.status(200).json({
      message: "Login successful",
      data: { token },
      redirect: url,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "Error logging in student",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Internal server error",
    });
  }
};

exports.completeProfile = async (req, res) => {
  try {
    const studentId = req.user.id; // From auth middleware
    const profileData = req.body;

    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // Update all profile fields
    Object.assign(student, profileData);
    student.auth.isProfileComplete = true;

    await student.save();

    res.status(200).json({
      message: "Profile completed successfully",
    });
  } catch (error) {
    console.error("Profile completion error:", error);
    res.status(500).json({
      message: "Error completing profile",
      error: error.message,
    });
  }
};
