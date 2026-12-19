const crypto = require("node:crypto");
const mongoose = require("mongoose");
const { sendOTPMail } = require("./emailService");

const Verification = mongoose.model("EmailVerification", new mongoose.Schema({
  _id: String, // normalized email
  codeHash: String,
  attempts: Number,
  proofHash: String,
  sentAt: Date,
  expiresAt: { type: Date, expires: 0 },
}));

function digest(email, value) {
  return crypto.createHmac("sha256", process.env.JWT_SECRET)
    .update(email + ":" + value).digest("hex");
}

exports.issueCode = async email => {
  const code = crypto.randomInt(100000, 1000000).toString();
  const codeHash = digest(email, code);
  const now = Date.now();
  try {
    await Verification.updateOne(
      { _id: email, sentAt: { $lte: new Date(now - 120000) } },
      {
        $set: { codeHash, attempts: 0, sentAt: new Date(now), expiresAt: new Date(now + 120000) },
        $unset: { proofHash: 1 },
      },
      { upsert: true }
    );
  } catch (error) {
    if (error.code === 11000) return false;
    throw error;
  }
  if (!(await sendOTPMail(email, code))) {
    await Verification.deleteOne({ _id: email, codeHash });
    throw new Error("Email delivery failed");
  }
  return true;
};

exports.verifyCode = async (email, code) => {
  const active = { _id: email, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } };
  const proof = crypto.randomBytes(32).toString("hex");
  const result = await Verification.updateOne(
    { ...active, codeHash: digest(email, code) },
    {
      $unset: { codeHash: 1 },
      $set: { proofHash: digest(email, proof), expiresAt: new Date(Date.now() + 900000) },
    }
  );
  if (result.modifiedCount) return proof;
  await Verification.updateOne({ ...active, codeHash: { $exists: true } }, { $inc: { attempts: 1 } });
  return null;
};

exports.consumeProof = async (email, proof, session) => {
  if (typeof proof !== "string" || !proof) return false;
  const result = await Verification.deleteOne({
    _id: email, proofHash: digest(email, proof), expiresAt: { $gt: new Date() },
  }, { session });
  return result.deletedCount === 1;
};
