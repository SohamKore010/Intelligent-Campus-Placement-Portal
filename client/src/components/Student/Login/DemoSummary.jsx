import UniversityDirectory from "../UniversityDirectory";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";

function totals(rows) {
  return rows.reduce((result, row) => ({
    assessed: result.assessed + (row.assessed || 0), scoreTotal: result.scoreTotal + (row.scoreTotal || 0),
    students: result.students + row.students, placed: result.placed + row.placed,
    offers: result.offers + row.offers, totalCtc: result.totalCtc + row.totalCtc,
  }), { assessed: 0, scoreTotal: 0, students: 0, placed: 0, offers: 0, totalCtc: 0 });
}

export default function DemoSummary() {
  const [university, setUniversity] = useState("");
  const [branch, setBranch] = useState("");
  const { data: rows = [], isPending, refetch } = useQuery({
    queryKey: ["demo-summary"], staleTime: 120000, retry: 1,
    queryFn: async () => {
      const response = await fetch(import.meta.env.VITE_SERVER_API_URL + "/demo/summary");
      if (!response.ok) throw new Error("Summary unavailable");
      return (await response.json()).rows;
    },
  });
  const universities = [...new Set(rows.map(row => row.university).filter(Boolean))];
  const scoped = rows.filter(row => !university || row.university === university);
  const selected = scoped.filter(row => !branch || row.branch === branch);
  const years = [...new Set(selected.map(row => row.year))].sort();
  const { students, placed, offers, totalCtc, assessed, scoreTotal } = totals(selected);
  return (
    <section className="relative w-full max-w-lg text-slate-900 lg:order-first">
      <div className="mb-5 flex items-center gap-3 text-sm font-semibold text-indigo-700">
        <GraduationCap size={26} /> Intelligent Campus Placement Portal
      </div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Campus placements</h1>
      <p className="mt-3 mb-7 text-sm text-slate-600">Demo analytics · These results illustrate the portal and do not represent official university statistics.</p>
      {isPending ? <p role="status">Loading placement data…</p> : !rows.length ? (
        <button className="text-indigo-700 underline" onClick={() => refetch()}>Reload demo statistics</button>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <label htmlFor="demo-university" className="text-xs font-semibold uppercase tracking-wider text-slate-600">University</label>
          <select id="demo-university" value={university} onChange={e => setUniversity(e.target.value)}
            className="mt-1 mb-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="">All universities</option>
            {universities.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
          <label htmlFor="demo-branch" className="text-xs font-semibold uppercase tracking-wider text-slate-600">Branch</label>
          <select id="demo-branch" value={branch} onChange={e => setBranch(e.target.value)}
            className="mt-1 mb-6 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="">All branches</option>
            {[...new Set(scoped.map(row => row.branch))].map(name => <option key={name}>{name}</option>)}
          </select>
          <dl aria-live="polite" className="grid grid-cols-2 gap-5">
            {[["Students", students.toLocaleString("en-IN")], ["Students placed", placed.toLocaleString("en-IN")],
              ["Offers", offers.toLocaleString("en-IN")], ["Average package", offers ? (totalCtc / offers / 100000).toFixed(2) + " LPA" : "—"]]
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-slate-600">{label}</dt>
                  <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
          </dl>
          {assessed > 0 && (
            <div className="mt-5 rounded-xl bg-indigo-50 p-4 text-indigo-950">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">Mean model score</span>
                <strong className="text-xl tabular-nums">{(100 * scoreTotal / assessed).toFixed(1)}%</strong>
              </div>
              <p className="mt-1 text-xs">Average prediction for {assessed.toLocaleString("en-IN")} demo students. The chart below uses recorded offers.</p>
            </div>
          )}
          {universities.length > 1 && (
            <details className="mt-5 text-sm">
              <summary className="cursor-pointer font-semibold text-indigo-700">Compare demo universities</summary>
              <table className="mt-3 w-full text-right text-xs tabular-nums">
                <caption className="mb-2 text-left text-slate-500">{branch || "All branches"} · all graduation years</caption>
                <thead><tr><th className="text-left">University</th><th>Students</th><th className="pl-2">Placed</th></tr></thead>
                <tbody>{universities.map(name => {
                  const group = totals(rows.filter(r => r.university === name && (!branch || r.branch === branch)));
                  return (
                    <tr key={name} className="border-b border-slate-100">
                      <th scope="row" className="py-2 pr-2 text-left font-medium">{name}</th>
                      <td>{group.students.toLocaleString("en-IN")}</td>
                      <td className="pl-2">{group.students ? (100 * group.placed / group.students).toFixed(1) + "%" : "—"}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </details>
          )}
          <h2 className="mt-6 border-t border-slate-200 pt-5 text-sm font-semibold">Placement rate by graduation year</h2>
          {years.map(year => {
            const cohort = totals(selected.filter(row => row.year === year));
            const rate = (cohort.placed * 100 / cohort.students).toFixed(1);
            return (
              <div key={year} className="mt-3 flex items-center gap-3 text-sm tabular-nums">
                <span>{year}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-indigo-50">
                  <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: rate + "%" }} />
                </div>
                <span className="w-14 text-right font-medium">{rate}%</span>
              </div>
            );
          })}
        </div>
      )}
      <UniversityDirectory />
    </section>
  );
}
