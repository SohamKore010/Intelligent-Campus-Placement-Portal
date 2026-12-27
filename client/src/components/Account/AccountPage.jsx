import { useContext, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Cookies from "js-cookie";
import { toast } from "react-toastify";
import { clearAuth } from "../../redux/authSlice";
import ErrorOverlay from "../Global/ErrorOverlay";
import { FacultyAvatar, StudentAvatar, UniversityMark } from "../Portal/Identity";
import { accountArea } from "./accountArea";
import { DisplayContext } from "./displayContext";

async function request(area, token, path = "", body) {
  const response = await fetch(import.meta.env.VITE_SERVER_API_URL + "/" + area + "/account" + path, {
    method: body ? "PUT" : "GET",
    headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const error = new Error(result?.message || "Unable to reach your account. Please try again.");
    error.status = response.status;
    throw error;
  }
  return result;
}

function dateLabel(value, time = false) {
  if (!value) return "Unavailable";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    ...(time && { timeStyle: "short" }),
  });
}

function Profile({ user, area, save }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const fields =
    area === "student"
      ? [
          ["firstName", "First name"],
          ["lastName", "Last name"],
        ]
      : [["name", "Full name"]];
  if (area !== "admin") fields.push(["phoneNumber", "Phone number"]);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await save(Object.fromEntries(new FormData(event.currentTarget)));
      setEditing(false);
      toast.success("Profile saved");
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  if (error?.status === 401) return <ErrorOverlay statusCode={401} />;
  return (
    <>
      <section className="account-panel">
        <div className="account-heading">
          <div>
            <h2>Personal details</h2>
            <p>Your sign-in email and role are read-only.</p>
          </div>
          {!editing && (
            <button className="account-action" onClick={() => setEditing(true)}>
              <Pencil size={16} /> Edit profile
            </button>
          )}
        </div>
        {editing ? (
          <form onSubmit={submit}>
            <div className="account-grid">
              {fields.map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input
                    name={name}
                    defaultValue={user[name] || ""}
                    required
                    maxLength={name === "phoneNumber" ? 10 : name === "name" ? 120 : 60}
                    type={name === "phoneNumber" ? "tel" : "text"}
                    pattern={name === "phoneNumber" ? "[0-9]{10}" : undefined}
                    title={name === "phoneNumber" ? "Enter a 10-digit phone number" : undefined}
                    autoComplete={
                      {
                        name: "name",
                        firstName: "given-name",
                        lastName: "family-name",
                        phoneNumber: "tel-national",
                      }[name]
                    }
                  />
                </label>
              ))}
            </div>
            {error && <p role="alert">{error.message}</p>}
            <div className="account-actions">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setEditing(false);
                  setError(null);
                }}
              >
                Cancel
              </button>
              <button className="account-action" disabled={busy}>
                <Check size={16} />
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        ) : (
          <dl className="account-grid">
            <Detail icon={<UserRound />} label="Full name" value={user.name} />
            <Detail icon={<Mail />} label="Email" value={user.email} />
            {area !== "admin" && <Detail icon={<Phone />} label="Phone number" value={user.phoneNumber} />}
            <Detail icon={<ShieldCheck />} label="Role" value={user.role} />
            <Detail icon={<CalendarDays />} label="Member since" value={dateLabel(user.registered)} />
            <Detail icon={<Clock />} label="Last sign-in" value={dateLabel(user.lastLogin, true)} />
          </dl>
        )}
      </section>
      {area !== "admin" && (
        <section className="account-panel">
          <div className="account-heading">
            <div>
              <h2>{area === "faculty" ? "University" : "Academic details"}</h2>
            </div>
            {area === "student" && (
              <Link to="/student/update-profile">
                Update academic profile <ArrowRight size={16} />
              </Link>
            )}
          </div>
          <dl className="account-grid">
            <Detail
              label="Assigned university"
              icon={user.university ? <UniversityMark name={user.university} size={40} /> : <Building2 />}
              value={user.university}
            />
            {user.collegeName && user.collegeName !== user.university && (
              <Detail label="University or college entered at signup" value={user.collegeName} />
            )}
            {area === "student" && (
              <>
                <Detail label="Roll number" value={user.rollNumber} />
                <Detail label="Degree" value={user.degree} />
                <Detail label="Branch" value={user.branch} />
                <Detail label="Graduation year" value={user.graduationYear} />
              </>
            )}
          </dl>
        </section>
      )}
    </>
  );
}

function Detail({ icon, label, value }) {
  return (
    <div className="account-detail">
      {icon}
      <div>
        <dt>{label}</dt>
        <dd>{value || "Not provided"}</dd>
      </div>
    </div>
  );
}

function PasswordField({ name, label }) {
  const [visible, setVisible] = useState(false);
  const current = name === "currentPassword";
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <div className="account-secret">
        <input
          id={name}
          name={name}
          required
          type={visible ? "text" : "password"}
          autoComplete={current ? "current-password" : "new-password"}
          minLength={current ? 1 : 12}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

function SettingsPanel({ user, updatePassword }) {
  const display = useContext(DisplayContext);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const { currentPassword, newPassword, confirmation } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    if (confirmation !== newPassword) return setError(new Error("The new passwords do not match."));
    if (newPassword.trim().length < 12 || new TextEncoder().encode(newPassword).length > 72) {
      return setError(new Error("Use at least 12 characters and at most 72 bytes."));
    }
    if (currentPassword === newPassword) return setError(new Error("Choose a different password."));
    setBusy(true);
    setError(null);
    try {
      await updatePassword({ currentPassword, newPassword });
    } catch (failure) {
      setError(failure);
      setBusy(false);
    }
  }
  if (error?.status === 401) return <ErrorOverlay statusCode={401} />;
  return (
    <>
      <section className="account-panel">
        <div className="account-heading">
          <div>
            <h2>Display preferences</h2>
            <p>
              {display.storageError
                ? "Your browser blocked saving. Changes apply to this session only."
                : "Changes are saved automatically for your account on this browser."}
            </p>
          </div>
        </div>
        {[
          ["large", "Larger text", "Increase the size of form fields and dashboard text."],
          ["reduced", "Reduce motion", "Limit transitions and animations across the portal."],
        ].map(([key, title, hint]) => (
          <label className="account-toggle" key={key}>
            <span>
              {title}
              <small>{hint}</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label={title}
              checked={display[key]}
              onChange={(e) => display.change({ [key]: e.target.checked })}
            />
          </label>
        ))}
      </section>
      <section className="account-panel">
        <div className="account-heading">
          <div>
            <h2>Change password</h2>
            <p>
              Use at least 12 characters and at most 72 bytes. Changing your password signs you out on all
              devices.
            </p>
          </div>
        </div>
        <form onSubmit={submit}>
          <input type="hidden" autoComplete="username" value={user.email} readOnly />
          <div className="account-grid">
            <PasswordField name="currentPassword" label="Current password" />
            <div className="account-gap" />
            <PasswordField name="newPassword" label="New password" />
            <PasswordField name="confirmation" label="Confirm new password" />
          </div>
          {error && <p role="alert">{error.message}</p>}
          <div className="account-actions">
            <button className="account-action" disabled={busy}>
              <KeyRound size={16} />
              {busy ? "Updating…" : "Change password"}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}

export default function AccountPage({ tab }) {
  const { role, token, userId } = useSelector((state) => state.auth);
  const area = accountArea(role);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const key = ["account", area, userId];
  const {
    data: user,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: key,
    queryFn: () => request(area, token),
    retry: false,
    refetchOnWindowFocus: false,
  });
  async function save(fields) {
    const updated = await request(area, token, "/profile", fields);
    cache.setQueryData(key, updated);
    cache.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "account" });
  }
  async function updatePassword(passwords) {
    const result = await request(area, token, "/password", passwords);
    Cookies.remove("userCookie");
    cache.clear();
    dispatch(clearAuth());
    navigate("/login/" + area, { replace: true });
    toast.success(result.message);
  }

  if (error?.status === 401 || error?.status === 403) return <ErrorOverlay statusCode={error.status} />;
  return (
    <div className="account-page">
      <Link to={"/" + area + "/dashboard"} className="account-back">
        <ArrowLeft size={16} /> Dashboard
      </Link>
      {isPending ? (
        <p className="account-panel" role="status">
          Loading your account…
        </p>
      ) : error ? (
        <div className="account-panel">
          <p role="alert">Your account could not be loaded.</p>
          <button className="account-action" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <header className="account-intro">
            {area === "student" ? (
              <StudentAvatar
                student={{ id: user.id, personal: { photograph: user.photograph } }}
                size={76}
              />
            ) : area === "faculty" ? (
              <FacultyAvatar faculty={user} size={76} />
            ) : (
              <span className="admin-monogram">
                {user.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase()}
              </span>
            )}
            <div>
              <span className="portal-eyebrow">{user.role}</span>
              <h1>{user.name}</h1>
              <p>{user.email}</p>
            </div>
          </header>
          <nav aria-label="Account pages">
            <NavLink to={"/" + area + "/profile"}>
              <UserRound size={17} /> Profile
            </NavLink>
            <NavLink to={"/" + area + "/settings"}>
              <Settings size={17} /> Settings
            </NavLink>
          </nav>
          {tab === "profile" ? (
            <Profile user={user} area={area} save={save} />
          ) : (
            <SettingsPanel user={user} updatePassword={updatePassword} />
          )}
        </>
      )}
    </div>
  );
}
