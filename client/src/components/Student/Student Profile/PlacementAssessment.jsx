import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Cookies from "js-cookie";

const branches = ["Computer Engineering", "Information Technology", "Electronics and Telecommunication",
  "Mechanical Engineering", "Civil Engineering"];
const fields = [
  ["cgpa", "CGPA", 10], ["avg_test_score", "Average test score", 100],
  ["technical_score", "Technical score", 100], ["aptitude_score", "Aptitude score", 100],
];
const input = "mt-2 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal text-slate-900 focus:ring-2 focus:ring-indigo-500";

function ExperienceSection({ saved, internship = false }) {
  const field = internship ? "num_internships" : "num_projects";
  const [count, setCount] = useState(saved[field] ?? "");
  const [rows, setRows] = useState((internship ? saved.internships : saved.projectNames) || []);
  const total = Number(count);
  const length = Number.isInteger(total) && total >= 0 && total <= 100 ? total : 0;

  function update(index, value) {
    setRows(current => {
      const next = [...current];
      next[index] = value;
      return next;
    });
  }

  return (
    <section className="min-w-0 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 sm:col-span-2">
      <label className="flex items-center justify-between gap-3 text-base font-semibold">
        {internship ? "Internships" : "Projects"} (count)
        <input type="number" required min={0} max={100} step={1} name={field}
          className="w-24 rounded-lg border border-slate-300 bg-white p-2 font-normal text-slate-900"
          value={count} onChange={event => setCount(event.target.value)} />
      </label>
      {length > 0 && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {Array.from({ length }, (_, i) => {
            const row = rows[i];
            if (!internship) return (
              <label key={i}>Project {i + 1} name
                <input className={input} maxLength={120} name="projectNames" placeholder="e.g. Campus placement portal"
                  value={row || ""} onChange={event => update(i, event.target.value)} />
              </label>
            );
            return (
              <fieldset key={i} className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                  Internship {i + 1}
                </legend>
                <label>Company name
                  <input className={input} maxLength={120} name="company" placeholder="e.g. Infosys"
                    value={row?.company || ""} required={!!row?.role?.trim()}
                    onChange={event => update(i, { ...row, company: event.target.value })} />
                </label>
                <label>Role
                  <input className={input} maxLength={120} name="role" placeholder="e.g. Data analyst intern"
                    value={row?.role || ""} required={!!row?.company?.trim()}
                    onChange={event => update(i, { ...row, role: event.target.value })} />
                </label>
              </fieldset>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function PlacementAssessment({ profile, onDetails }) {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const saved = profile.selfAssessment || profile.predictions || {};
  const branch = saved.branch || profile.academic?.branch;
  const skills = saved.skills?.length ? saved.skills : profile.professional?.skills;
  const mutation = useMutation({
    mutationFn: async payload => axios.post(import.meta.env.VITE_SERVER_API_URL + "/student/predict", payload, {
      headers: { Authorization: "Bearer " + Cookies.get("userCookie") },
    }),
    onSuccess: ({ data }) => {
      cache.setQueryData(["student", "get", "dashboard"], old => old && ({
        ...old, student: { ...old.student, selfAssessment: data.prediction },
      }));
      cache.invalidateQueries({ queryKey: ["student"] });
      navigate("/student/dashboard");
    },
  });
  function submit(event) {
    event.preventDefault();
    if (mutation.isPending) return;
    const form = new FormData(event.currentTarget);
    const roles = form.getAll("role");
    const internships = form.getAll("company").map((company, i) => ({ company, role: roles[i] }));
    form.delete("company");
    form.delete("role");
    const values = { ...Object.fromEntries(form), projectNames: form.getAll("projectNames"), internships };
    values.skills = values.skills.split(",").map(s => s.trim()).filter(Boolean);
    mutation.mutate(values);
  }
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-indigo-700">Placement analytics</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Placement assessment</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Enter your academic results and experience to estimate placement chances. Your latest assessment is saved.
          Faculty can see student scores. No documents are required.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-5 text-sm font-medium text-slate-700">
          <fieldset disabled={mutation.isPending} className="grid gap-5 sm:grid-cols-2">
            <label className="sm:col-span-2">Engineering branch
              <select name="branch" className={input} required defaultValue={branches.includes(branch) ? branch : ""}>
                <option value="">Select branch</option>
                {branches.map(name => <option key={name}>{name}</option>)}
              </select>
            </label>
            {fields.map(([key, label, max]) => (
              <label key={key}>{label} <span className="font-normal text-slate-500">(out of {max})</span>
                <input type="number" required min={0} max={max} step="any" className={input}
                  name={key} defaultValue={saved[key] ?? (key === "cgpa" ? profile.academic?.cgpa : "")} />
              </label>
            ))}
            <div className="sm:col-span-2">
              <h2 className="text-lg font-bold text-slate-900">Project and internship experience</h2>
              <p className="mt-1 font-normal text-slate-600">
                Enter each count, including zero. Names and roles are optional and saved with your assessment.
                The model uses the counts only for this section.
              </p>
            </div>
            <ExperienceSection saved={saved} />
            <ExperienceSection saved={saved} internship />
            <label className="sm:col-span-2">Skills for company matching (optional)
              <input type="text" className={input} name="skills" maxLength={600}
                defaultValue={skills?.join(", ") || ""} placeholder="Python, SQL, React" />
              <span className="mt-2 block text-xs font-normal">Separate up to 30 skills with commas. Each can have up to 60 characters.</span>
            </label>
          </fieldset>
          {mutation.isError && <p role="alert" className="text-red-700">
            {mutation.error.response?.status === 401 ? "Sign in again to save your assessment." :
              mutation.error.response?.data?.message || "Connection failed. Try submitting again."}
          </p>}
          <button disabled={mutation.isPending} className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-70">
            {mutation.isPending ? "Running the model… This may take a minute." : "Save and view analysis"}
          </button>
        </form>
        <button type="button" disabled={mutation.isPending} onClick={onDetails}
          className="mt-6 text-sm font-semibold text-indigo-700 underline">Edit detailed profile (optional)</button>
      </div>
    </main>
  );
}
