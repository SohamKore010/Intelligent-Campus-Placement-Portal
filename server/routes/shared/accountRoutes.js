// Mounted after each area's existing role and active-account middleware.
const router = require("express").Router();
const { rateLimit } = require("express-rate-limit");
const asyncHandler = require("express-async-handler");
const account = require("../../controller/shared/accountController");

router.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

router.get("/", asyncHandler(account.profile));
router.put("/avatar", asyncHandler(account.updateAvatar));
router.put("/profile", asyncHandler(account.updateProfile));
router.put("/password", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  keyGenerator: req => String((req.admin || req.faculty || req.student)._id),
  message: { message: "Too many password attempts. Try again in 15 minutes." },
}), asyncHandler(account.changePassword));

module.exports = router;
