import { createElement, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  ArrowDown,
  Eye,
  EyeOff,
  GraduationCap,
  BookOpen,
  ShieldCheck,
  Mail,
  LockKeyhole,
} from "lucide-react";
import { Brand, StudentAvatar } from "./Identity";
import DemoSummary from "../Student/Login/DemoSummary";

const roles = {
  student: {
    title: "Student",
    icon: GraduationCap,
    image: "students",
    headline: "Explore your placement potential.",
    description: "Use your scores, projects and internships to discover your strongest company matches.",
    hint: "Sign in to view your assessment and company matches.",
  },
  faculty: {
    title: "Faculty",
    icon: BookOpen,
    image: "prof",
    headline: "Track every graduating class.",
    description: "Compare outcomes across branches, review student profiles and follow placement trends.",
    hint: "Use the faculty account provided by your university administrator.",
  },
  admin: {
    title: "Admin",
    icon: ShieldCheck,
    image: "campus",
    headline: "Manage your campus network.",
    description: "Oversee university profiles, faculty accounts and student enrolment in one place.",
    hint: "Sign in to manage universities, faculty and students.",
  },
};

export default function LoginPage({ role, mutation }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ mode: "onBlur" });
  const [show, setShow] = useState(false);
  const info = roles[role];
  const pending = mutation.isPending;
  const error = mutation.error?.response?.data?.message || mutation.error?.message;
  return (
    <div className="portal-public">
      <header className="login-nav">
        <div className="portal-wrap">
          <Brand />
          <nav aria-label="Sign in as">
            {Object.entries(roles).map(([key, { title, icon: Icon }]) => (
              <Link key={key} to={"/login/" + key} aria-current={key === role ? "page" : undefined}>
                {createElement(Icon, { size: 18 })}
                {title}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="portal-wrap">
        <div className="signin-layout">
          <section className="campus-photo">
            <img src={"/campus/" + info.image + ".webp"} alt="" fetchPriority="high" />
            <div className="campus-caption">
              <h1>{info.headline}</h1>
              <p>{info.description}</p>
              <a href="#placements">
                <span className="avatar-stack" aria-hidden="true">
                  {[2, 9, 17, 29].map((id) => (
                    <StudentAvatar student={{ id }} size={35} key={id} />
                  ))}
                </span>
                Explore placement analytics <ArrowDown size={16} />
              </a>
            </div>
          </section>
          <section className="signin-card">
            <h2>{info.title} Login</h2>
            <p>{info.hint}</p>
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
              {error && (
                <p role="alert" className="login-error">
                  {error}
                </p>
              )}
              <label htmlFor="email">{role === "student" ? "Student Email" : "Email"}</label>
              <div className="login-input">
                <Mail size={18} />
                <input
                  type="email"
                  id="email"
                  autoComplete="username"
                  placeholder="Enter your email"
                  disabled={pending}
                  aria-invalid={!!errors.email}
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Enter a valid email address",
                    },
                  })}
                />
              </div>
              {errors.email && (
                <span role="alert" className="login-error">
                  {errors.email.message}
                </span>
              )}
              <div className="password-label">
                <label htmlFor="password">Password</label>
                <Link to={"/forgot-password?role=" + role}>Forgot Password?</Link>
              </div>
              <div className="login-input">
                <LockKeyhole size={18} />
                <input
                  type={show ? "text" : "password"}
                  id="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={pending}
                  aria-invalid={!!errors.password}
                  {...register("password", { required: "Password is required" })}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <span role="alert" className="login-error">
                  {errors.password.message}
                </span>
              )}
              <button className="login-submit" disabled={pending}>
                {pending ? "Signing in…" : role === "student" ? "Log In" : "Sign In"}{" "}
                <ArrowRight size={18} />
              </button>
            </form>
            <div className="signin-foot">
              {role === "student" ? (
                <>
                  New to the portal? <Link to="/student/create-profile">Create account</Link>
                </>
              ) : (
                <Link to="/login/student">Go to student login</Link>
              )}
            </div>
          </section>
        </div>
        <DemoSummary />
      </main>
      <footer className="portal-wrap">
        Intelligent Campus Placement Portal<a href="/credits.txt">Image credits</a>
      </footer>
    </div>
  );
}
