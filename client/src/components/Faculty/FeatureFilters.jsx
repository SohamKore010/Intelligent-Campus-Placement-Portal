import { useState } from "react";

const metrics = [
  ["probability", "Model score (%)"], ["cgpa", "CGPA", 10],
  ["technical_score", "Technical (%)"], ["aptitude_score", "Aptitude (%)"],
  ["avg_test_score", "Test average (%)"], ["num_projects", "Projects", 100, 1],
  ["num_internships", "Internships", 100, 1], ["backlogs", "Backlogs", 100, 1],
  ["tenth", "Class 10 (%)"], ["twelfth", "Class 12 (%)"], ["age", "Age", 100, 1],
];
const input = "mt-1 min-w-0 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm font-normal focus:ring-2 focus:ring-indigo-500";

export default function FeatureFilters({ filters, programs, onApply }) {
  const [values, setValues] = useState(filters);
  const branches = programs.filter(p => !values.degreeProgram || p.value === values.degreeProgram)
    .flatMap(p => p.branches || []);
  const sections = branches.filter(b => !values.branch || b.name === values.branch).flatMap(b => b.sections || []);
  function select(key, label, options, reset) {
    return (
      <label>{label}
        <select className={input} value={values[key] || ""}
          onChange={e => setValues({ ...values, ...reset, [key]: e.target.value })}>
          <option value="">All</option>
          {[...new Set(options)].sort().map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
    );
  }
  function field(key, props) {
    return <input className={input} value={values[key] ?? ""}
      onChange={e => setValues({ ...values, [key]: e.target.value })} {...props} />;
  }
  function apply(event) {
    event.preventDefault();
    onApply(Object.fromEntries(Object.entries(values).filter(([, value]) => String(value).trim())));
  }
  return (
    <form onSubmit={apply} className="text-sm font-medium text-slate-800">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {select("degreeProgram", "Degree", programs.map(p => p.value), { branch: "", section: "" })}
        {select("branch", "Branch", branches.map(b => b.name), { section: "" })}
        {select("section", "Section", sections)}
        <label>Graduation year{field("graduationYear", { type: "number", min: 1900, max: 2100, placeholder: "Any year" })}</label>
        <label className="sm:col-span-2">Skills · match all{field("skills", { placeholder: "Python, AWS", maxLength: 300 })}</label>
        {metrics.map(([key, label, max = 100, step = "any"]) => (
          <fieldset className="min-w-0" key={key}>
            <legend>{label}</legend>
            <div className="flex gap-2">
              {field(key + "Min", { type: "number", min: 0, max, step, placeholder: "Min", "aria-label": label + " minimum" })}
              {field(key + "Max", { type: "number", min: values[key + "Min"] || 0, max, step, placeholder: "Max", "aria-label": label + " maximum" })}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="sticky bottom-0 mt-5 flex items-center justify-between border-t border-slate-200 bg-white py-3">
        <button type="button" onClick={() => setValues({})} className="p-2 text-indigo-700">Reset fields</button>
        <button className="rounded-lg bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700">Apply filters</button>
      </div>
    </form>
  );
}
