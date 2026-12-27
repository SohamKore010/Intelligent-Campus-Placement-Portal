import { universities } from "./universities";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";
import DecorativeBackground from "./Login/DecorativeBackground";

function Field({ label, name, type = "text", ...options }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium text-slate-700">{label}</label>
      <div className="relative mt-1">
        <input id={name} name={name} required type={visible ? "text" : type}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          {...options} />
        {type === "password" && (
          <button type="button" className="absolute inset-y-0 right-3 text-slate-500"
            aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
            onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
}

const maharashtraNames = ["Savitribai Phule Pune University", "BATU", "Shivaji University", "Mumbai University", "DY Patil University"];
const otherNames = universities.map(([name]) => name).filter(name => !maharashtraNames.includes(name) && name !== "University of Mumbai");

export default function StudentRegistrationForm() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [university, setUniversity] = useState("");
  const [pending, setPending] = useState(false);

  async function register(event) {
    event.preventDefault();
    if (pending) return;
    const { confirm, ...data } = Object.fromEntries(new FormData(event.currentTarget));
    if (data.password !== confirm) return setError("The passwords don’t match.");
    if (!/[a-z]/.test(data.password) || !/[A-Z]/.test(data.password) ||
        !/[0-9]/.test(data.password) || !/[^a-zA-Z0-9\s]/.test(data.password) ||
        new TextEncoder().encode(data.password).length > 72) {
      return setError("Use uppercase and lowercase letters, a number and a symbol. Maximum 72 bytes.");
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch(import.meta.env.VITE_SERVER_API_URL + "/student/register", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) return setError(result.message || "Unable to register.");
      toast.success("Account created. Sign in with your email and password.");
      navigate("/login/student", { replace: true });
    } catch {
      setError("The server is unavailable. Please try again in a minute.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-white p-4 sm:p-8">
      <DecorativeBackground />
      <section className="relative w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-xl sm:p-8">
        <Link className="text-sm font-medium text-indigo-700" to="/login/student">← Student login</Link>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Create a student account</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in with your email and password.</p>
        <form className="mt-6 space-y-4" onSubmit={register}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="firstName" label="First name" maxLength={60} />
            <Field name="lastName" label="Last name" maxLength={60} />
          </div>
          <div>
            <label htmlFor="university" className="text-sm font-medium text-slate-700">University</label>
            <select id="university" required value={university} onChange={e => setUniversity(e.target.value)}
              name={university === "other" ? undefined : "universityName"}
              className="mt-1 mb-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900">
              <option value="">Select your university</option>
              <optgroup label="Maharashtra">
                {maharashtraNames.map(name => <option key={name}>{name}</option>)}
              </optgroup>
              <optgroup label="Other universities">
                {otherNames.map(name => <option key={name}>{name}</option>)}
              </optgroup>
              <option value="other">Other · enter manually</option>
            </select>
            {university === "other" && <Field name="universityName" label="University or college name" minLength={3} maxLength={100}
              placeholder="Type your university name" autoComplete="organization" />}
            <p className="mt-1 text-xs text-slate-500">Your choice appears on your profile. Self-registration gives access to the Pune workspace only.</p>
          </div>
          <Field name="email" label="Student email" type="email" autoComplete="username" maxLength={254} />
          <Field name="phoneNumber" label="Phone number" type="tel" inputMode="numeric" pattern="[0-9]{10}"
            title="Enter 10 digits" maxLength={10} placeholder="10 digits" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="password" label="Password" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
            <Field name="confirm" label="Confirm password" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
          </div>
          <p className="text-xs text-slate-600">Use 8 or more characters, uppercase and lowercase letters, a number and a symbol.</p>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={pending} className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {pending ? "Creating account…" : "Create account"}
          </button>
        </form>
      </section>
    </main>
  );
}
