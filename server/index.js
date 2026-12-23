require("events").EventEmitter.defaultMaxListeners = 15;
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");
require("dotenv").config();

const AdminRoutes = require("./routes/admin/adminRoute");
const FacultyRoutes = require("./routes/faculty/facultyRoutes");
const SharedRoutes = require("./routes/shared/sharedRoute");
const StudentRoutes = require("./routes/student/studentRoutes");

const { connectDB } = require("./config/db.js");

const { scheduleProfileUpdateReminders } = require("./services/cronJobs");

const demoCampus = require("./services/demoCampus");
const app = express();

app.use(cors({ origin: `${process.env.CLIENT_URL}`, credentials: true }));
app.use(express.json());
if (process.env.RENDER) app.set("trust proxy", 1);
app.set("json replacer", (key, value) => key === "password" ? undefined : value);
app.get("/health", (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});

const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });
app.use(["/student/login", "/faculty/login", "/admin/login"], authLimit);
app.use(["/student/register", "/forgot-password"], rateLimit({
  windowMs: 15 * 60 * 1000, limit: 6,
  message: { message: "Too many email requests. Please try again later." },
}));

app.get("/demo/summary", demoCampus.demoSummary);
app.use("/admin", AdminRoutes);
app.use("/faculty", FacultyRoutes);
app.use("/student", StudentRoutes);
app.use("/", SharedRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.name === "MulterError" || error.status === 400) {
    return res.status(400).json({ message: "Invalid request or unsupported upload (5 MB maximum)." });
  }
  res.status(500).json({ message: "Request failed" });
});

async function start() {
  for (const key of ["MONGO_URL", "JWT_SECRET", "CLIENT_URL", "ML_API_SECRET", "ML_API_URL",
    "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "EMAIL_FROM", "BREVO_API_KEY"]) {
    if (!process.env[key]) throw new Error("Missing " + key);
  }
  await connectDB();
  if (process.env.INITIAL_ADMIN_PASSWORD) await require("./seedAdmin")();
  try {
    await demoCampus.seedDemoCampus();
    await demoCampus.seedDemoAssessments();
  } catch (error) {
    console.error("Demo import rolled back", error.name, error.code);
  }
  if (process.env.PROFILE_REMINDERS === "enabled") scheduleProfileUpdateReminders();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log("Listening on port", port));
}

if (require.main === module) {
  start().catch(error => {
    console.error("Startup failed", error.message.startsWith("Missing ") ? error.message : error.name);
    process.exit(1);
  });
}
module.exports = app;
