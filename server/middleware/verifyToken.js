const jwt = require("jsonwebtoken");
const { Student } = require("../models/Student");
const staff = require("./Shared/verifyTokenAndRoleAll")();
const managers = require("./Shared/verifyToken")();

module.exports = () => async (req, res, next) => {
  if (req.method !== "GET") return managers(req, res, next);
  try {
    const header = req.get("Authorization");
    if (!header?.startsWith("Bearer ")) return res.sendStatus(401);
    const { id, role, sessionVersion } = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    if (role === "Student") {
      const student = await Student.exists({
        _id: id, "academic.university": req.params.id, isSample: { $ne: true },
        sessionVersion: sessionVersion ?? { $exists: false },
        "auth.isDeactivated": false, "auth.status": "active",
      });
      if (!student) return res.sendStatus(403);
      req.userType = role;
      return next();
    }
    return staff(req, res, () => {
      if (req.user.university && String(req.user.university) !== req.params.id) return res.sendStatus(403);
      next();
    });
  } catch {
    return res.sendStatus(401);
  }
};
