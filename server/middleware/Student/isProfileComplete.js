const { isDemoSignup } = require("../../services/demoCampus");

module.exports = (req, res, next) => {
  if (!req.student.auth.isProfileComplete && !isDemoSignup(req.student)) {
    return res.status(403).json({ redirect: "/student/complete-profile" });
  }
  next();
};
