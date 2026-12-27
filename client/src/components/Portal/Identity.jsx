import { useState } from "react";
import { accountArea } from "../Account/accountArea";
import { useAccount } from "../Account/useAccount";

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

// Keep each person's illustration stable across lists, dashboards and searches.
function Portrait({ person, photo, folder, count, size, offset = 0 }) {
  const [failed, setFailed] = useState("");
  const key = person._id || person.id || person.rollNumber || person.name || "";
  let hash = 2166136261;
  for (const ch of String(key)) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  // Mix high bits for staff IDs while keeping existing student assignments intact.
  const seed = folder === "avatars" ? hash : hash ^ (hash >>> 16);
  const chosen = Number.isInteger(person.avatarId) && person.avatarId >= 0 && person.avatarId < 74;
  const index = chosen ? person.avatarId : offset + ((seed >>> 0) % count);
  const src = chosen
    ? index < 50 ? "/avatars/" + index + ".svg" : "/faculty-avatars/" + (index - 50) + ".svg"
    : "/" + folder + "/" + index + ".svg";
  const usePhoto = !chosen && photo && failed !== photo;
  const hue = chosen || folder === "avatars" ? (index * 137) % 360 : (hash >>> 8) % 360;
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
        src={usePhoto ? photo : src}
        onError={usePhoto ? () => setFailed(photo) : undefined}
        alt=""
        loading="lazy"
        style={{ objectFit: usePhoto ? "cover" : "contain" }}
      />
    </span>
  );
}

export function StudentAvatar({ student, size = 44 }) {
  return (
    <Portrait
      person={student}
      photo={student.personal?.photograph || student.photograph}
      folder="avatars"
      count={50}
      size={size}
    />
  );
}

export function FacultyAvatar({ faculty, size = 52 }) {
  return (
    <Portrait
      person={faculty}
      photo={faculty.image}
      folder="faculty-avatars"
      count={12}
      offset={faculty.role?.toLowerCase() === "coordinator" ? 12 : 0}
      size={size}
    />
  );
}

export function AdminAvatar({ employee, size = 52 }) {
  return (
    <Portrait
      person={employee}
      photo={employee.image}
      folder="faculty-avatars"
      count={12}
      offset={employee.role === "Super Admin" ? 0 : 12}
      size={size}
    />
  );
}

export function AccountAvatar({ user, size }) {
  const area = accountArea(user.role);
  if (area === "admin") return <AdminAvatar employee={user} size={size} />;
  if (area === "faculty") return <FacultyAvatar faculty={user} size={size} />;
  return <StudentAvatar student={user} size={size} />;
}

export function CurrentAvatar({ size }) {
  const { data, userId, role } = useAccount();
  return <AccountAvatar user={data || { id: userId, role }} size={size} />;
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

export function Welcome({ role, title, subtitle }) {
  return (
    <section className="portal-welcome" data-role={role}>
      <CurrentAvatar size={74} />
      <div>
        <div className="portal-eyebrow">{role} dashboard</div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  );
}
