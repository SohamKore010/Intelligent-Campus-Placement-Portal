const mongoose = require("mongoose");

exports.connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 15000 });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
};
