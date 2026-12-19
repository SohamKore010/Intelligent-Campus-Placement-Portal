const { createClient } = require("@supabase/supabase-js");
const { randomUUID } = require("node:crypto");

const storage = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
}).storage;
const logos = storage.from("logos");
const documents = storage.from("student-files");

async function upload(bucket, directory, file) {
  const path = directory + "/" + randomUUID() + "." + file.extension;
  const { error } = await bucket.upload(path, file.buffer, { contentType: file.mimetype });
  if (error) throw new Error("File upload failed");
  return path;
}

exports.uploadLogo = async (directory, file) => {
  const path = await upload(logos, directory, file);
  return logos.getPublicUrl(path).data.publicUrl;
};

exports.uploadStudentFile = (id, file) => upload(documents, String(id), file);

function ownedBy(id, path) {
  return typeof path === "string" && path.startsWith(id + "/") &&
    /^[a-f0-9]{24}\/[a-f0-9-]{36}\.(pdf|jpg|png|docx?)$/.test(path);
}

async function remove(bucket, paths) {
  if (!paths.length) return;
  try {
    const { error } = await bucket.remove(paths);
    if (error) throw error;
  } catch {
    console.error("Storage cleanup failed. Review orphaned objects.");
  }
}

exports.removeStudentFiles = (id, paths) => remove(documents, paths.filter(path => ownedBy(id, path)));
exports.removeLogo = async url => {
  const prefix = logos.getPublicUrl("").data.publicUrl;
  if (url?.startsWith(prefix)) await remove(logos, [url.slice(prefix.length)]);
};

// Only sign stored paths after the caller has checked ownership or university.
exports.signStudentFiles = async student => {
  const files = [
    [student.personal, "photograph"],
    [student.social, "resume"],
    [student.documents?.aadhar?.document, "fileUrl"],
    [student.documents?.pan?.document, "fileUrl"],
  ];
  await Promise.all(files.map(async ([record, key]) => {
    const path = record?.[key];
    if (!ownedBy(student._id, path)) return;
    const { data, error } = await documents.createSignedUrl(path, 900);
    if (error) throw new Error("Unable to sign file");
    record[key] = data.signedUrl;
  }));
};
