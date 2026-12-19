const multer = require("multer");

const formats = {
  "image/jpeg": ["jpg", "ffd8ff"],
  "image/png": ["png", "89504e470d0a1a0a"],
  "application/pdf": ["pdf", "255044462d"],
  "application/msword": ["doc", "d0cf11e0a1b11ae1"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx", "504b0304"],
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4, fields: 20 },
});

function validateUploads(req, res, next) {
  const files = req.file ? [req.file] : Object.values(req.files || {}).flat();
  for (const file of files) {
    if (file.mimetype === "image/jpg") file.mimetype = "image/jpeg";
    const [extension, header] = formats[file.mimetype] || [];
    const validTypes = {
      logo: ["jpg", "png"], companyLogo: ["jpg", "png"], photograph: ["jpg", "png"],
      aadharDocument: ["pdf"], panDocument: ["pdf"], resume: ["doc", "docx", "pdf"],
    };
    if (!validTypes[file.fieldname]?.includes(extension) ||
        !file.buffer.subarray(0, header.length / 2).equals(Buffer.from(header, "hex"))) {
      return res.status(400).json({ message: "Invalid file for " + file.fieldname });
    }
    file.extension = extension;
  }
  next();
}

module.exports = { upload, validateUploads };
