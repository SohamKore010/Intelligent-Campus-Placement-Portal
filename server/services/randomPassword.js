const { randomBytes } = require("node:crypto");

exports.generateRandomPassword = () => randomBytes(15).toString("base64url");
