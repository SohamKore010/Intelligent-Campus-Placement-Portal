require("dotenv").config();
const mongoose = require("mongoose");
const Admin = require("./models/Admin");

async function seedAdmin() {
  const email = "sohamkore0100@gmail.com";
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  await Admin.init();
  const existing = await Admin.findOne({ email }).select("role");
  if (existing) {
    console.log("Admin email already registered. Current role:", existing.role);
    return;
  }
  if (!password || password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error("Provide an initial password of 12 or more characters, up to 72 bytes.");
  }
  try {
    await Admin.create({ name: "soham kore", email, password, role: "Super Admin" });
    console.log("Super Admin created. Remove INITIAL_ADMIN_PASSWORD from the environment.");
  } catch (error) {
    if (error.code !== 11000 || !(await Admin.exists({ email }))) throw error;
  }
}

if (require.main === module) {
  mongoose.connect(process.env.MONGO_URL)
    .then(seedAdmin)
    .catch(() => {
      console.error("Seed failed. Check database access and INITIAL_ADMIN_PASSWORD.");
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = seedAdmin;
