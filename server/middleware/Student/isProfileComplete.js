module.exports = (req, res, next) => {
  if (!req.student.auth.isProfileComplete) {
    return res.status(403).json({ redirect: "/student/complete-profile" });
  }
  next();
};
