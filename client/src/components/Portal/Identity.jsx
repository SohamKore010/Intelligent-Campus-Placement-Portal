const marks = {
  "Savitribai Phule Pune University": "pune.jpg",
  BATU: "batu.png",
  "Shivaji University": "shivaji.png",
  "Mumbai University": "mumbai.png",
  "University of Mumbai": "mumbai.png",
  "DY Patil University": "dy.png",
};

export function UniversityMark({ name, fallback, size = 44, full = false, decorative = false }) {
  const file = Object.hasOwn(marks, name) ? marks[name] : undefined;
  const src = file ? "/universities/" + file : fallback || "/demo-campus.svg";
  return (
    <span
      className={"campus-mark " + (full ? "full-mark" : "")}
      data-file={file}
      style={{ width: full ? "100%" : size, height: size }}
    >
      <img src={src} alt={decorative ? "" : name || "University"} loading="lazy" />
    </span>
  );
}

// Stable distribution across the 50 local illustrations. No student identifiers leave the browser.
export function StudentAvatar({ student, size = 44 }) {
  const photo = student.personal?.photograph;
  const key = student._id || student.id || student.rollNumber || student.name || "";
  let hash = 2166136261;
  for (const ch of String(key)) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  const index = (hash >>> 0) % 50;
  const hue = (index * 137) % 360;
  return (
    <span
      className="student-avatar"
      style={{
        width: size,
        height: size,
        background: "linear-gradient(145deg,hsl(" + hue + " 95% 90%),hsl(" + (hue + 47) + " 79% 68%))",
      }}
    >
      <img
        src={photo || "/avatars/" + index + ".svg"}
        alt=""
        loading="lazy"
        style={{ objectFit: photo ? "cover" : "contain" }}
      />
    </span>
  );
}

export function Brand() {
  return (
    <div className="portal-brand">
      <img width="42" height="42" alt="" src="/portal.svg" />
      <span>
        Campus Placement <b>Portal</b>
      </span>
    </div>
  );
}

export function Welcome({ role, title, student, subtitle }) {
  return (
    <section className="portal-welcome" data-role={role}>
      {student && <StudentAvatar student={student} size={74} />}
      <div>
        <div className="portal-eyebrow">{role} dashboard</div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  );
}
