import UniversityDirectory from "../UniversityDirectory";
import { createElement, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  BriefcaseBusiness,
  GraduationCap,
  IndianRupee,
  BrainCircuit,
  LayoutGrid,
} from "lucide-react";
import { UniversityMark } from "../../Portal/Identity";
import { PlacementTrend } from "../../Portal/Charts";

function totals(rows) {
  return rows.reduce(
    (result, row) => ({
      assessed: result.assessed + (row.assessed || 0),
      scoreTotal: result.scoreTotal + (row.scoreTotal || 0),
      students: result.students + row.students,
      placed: result.placed + row.placed,
      offers: result.offers + row.offers,
      totalCtc: result.totalCtc + row.totalCtc,
    }),
    { assessed: 0, scoreTotal: 0, students: 0, placed: 0, offers: 0, totalCtc: 0 },
  );
}

const pct = (value, total) => (total ? ((value * 100) / total).toFixed(1) + "%" : "—");

export default function DemoSummary() {
  const [university, setUniversity] = useState("");
  const [branch, setBranch] = useState("");
  const [metric, setMetric] = useState("Rate");
  const {
    data: rows = [],
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["demo-summary"],
    staleTime: 120000,
    retry: 1,
    queryFn: async () => {
      const response = await fetch(import.meta.env.VITE_SERVER_API_URL + "/demo/summary");
      if (!response.ok) throw new Error("Summary unavailable");
      return (await response.json()).rows;
    },
  });
  const universities = [...new Set(rows.map((row) => row.university).filter(Boolean))];
  const scoped = rows.filter((row) => !branch || row.branch === branch);
  const selected = scoped.filter((row) => !university || row.university === university);
  const { students, placed, offers, totalCtc, assessed, scoreTotal } = totals(selected);
  const trends = [...new Set(selected.map((row) => row.year))].sort().map((year) => {
    const group = totals(selected.filter((row) => row.year === year));
    return {
      year,
      placed: group.placed,
      total: group.students,
      rate: (group.placed * 100) / group.students,
    };
  });
  const groups = universities.map((name) => {
    const group = totals(scoped.filter((row) => row.university === name));
    const rate = group.students ? (group.placed * 100) / group.students : 0;
    return { name, ...group, rate };
  });
  const max = metric === "Rate" ? 100 : Math.max(1, ...groups.map((g) => g.placed));
  return (
    <section id="placements" className="insights">
      <div className="insights-title">
        <div>
          <h2>
            Placement analytics <span>Demo</span>
          </h2>
          <p>Explore sample results by university and branch. Figures are for demonstration only.</p>
        </div>
        <label>
          Branch
          <select value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">All branches</option>
            {[...new Set(rows.map((r) => r.branch))].sort().map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>
      {isPending ? (
        <p role="status" className="plot-empty">
          Loading placement data…
        </p>
      ) : !rows.length ? (
        <button className="plot-link" onClick={() => refetch()}>
          Reload demo statistics
        </button>
      ) : (
        <>
          <div className="campus-options" role="group" aria-label="University">
            {["", ...universities].map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={name === university}
                onClick={() => setUniversity(name)}
              >
                {name ? <UniversityMark decorative name={name} size={38} /> : <LayoutGrid size={23} />}
                {name || "All universities"}
              </button>
            ))}
          </div>
          <dl className="portal-stats" aria-live="polite">
            {[
              [Users, "Students", students.toLocaleString("en-IN")],
              [GraduationCap, "Students placed", placed.toLocaleString("en-IN")],
              [BriefcaseBusiness, "Offers", offers.toLocaleString("en-IN")],
              [
                IndianRupee,
                "Average package",
                offers ? (totalCtc / offers / 100000).toFixed(2) + " LPA" : "—",
              ],
              [BrainCircuit, "Mean model score", pct(scoreTotal, assessed)],
            ].map(([Icon, label, value]) => (
              <div key={label}>
                <dt>
                  {createElement(Icon, { size: 17 })}
                  {label}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="portal-plots">
            <PlacementTrend rows={trends} />
            <section className="plot-card">
              <div className="plot-head">
                <div>
                  <h3>Compare demo universities</h3>
                  <p>Choose a row to filter the dashboard.</p>
                </div>
                <div className="plot-switch" role="group" aria-label="Comparison metric">
                  {["Rate", "Placed"].map((label) => (
                    <button
                      type="button"
                      key={label}
                      aria-pressed={metric === label}
                      onClick={() => setMetric(label)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              {groups.map((g) => (
                <button
                  className="uni-row"
                  key={g.name}
                  aria-pressed={university === g.name}
                  onClick={() => setUniversity(g.name === university ? "" : g.name)}
                >
                  <UniversityMark decorative name={g.name} size={31} />
                  <span>
                    <span className="uni-name">{g.name}</span>
                    <span className="rank-track">
                      <span
                        style={{ width: ((metric === "Rate" ? g.rate : g.placed) * 100) / max + "%" }}
                      />
                    </span>
                  </span>
                  <span>
                    <b>
                      {metric === "Rate" ? pct(g.placed, g.students) : g.placed.toLocaleString("en-IN")}
                    </b>
                    <small>{g.students.toLocaleString("en-IN")} students</small>
                  </span>
                </button>
              ))}
            </section>
          </div>
          <p className="plot-note">
            The model score averages {assessed.toLocaleString("en-IN")} assessments. Placement rates count
            students with a recorded offer.
          </p>
        </>
      )}
      <UniversityDirectory />
    </section>
  );
}
