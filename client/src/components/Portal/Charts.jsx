import { CompanyMark } from "./CompanyMark";
import { useId, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartNoAxesCombined, Table2 } from "lucide-react";

const fmt = (number, unit) =>
  Number(number).toLocaleString("en-IN", {
    maximumFractionDigits: unit === " LPA" ? 2 : 1,
  }) + unit;

function Detail({ active, payload, unit, label }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="plot-tip">
      <b>{point.label}</b>
      <div>
        {label} · {fmt(point.amount, unit)}
      </div>
      {point.detail && <small>{point.detail}</small>}
    </div>
  );
}

// One scale per metric. The table is also accessible without hovering over the plot.
export function Trend({ title, data, options, subtitle, bars = false }) {
  const [key, setKey] = useState(options[0].key);
  const [table, setTable] = useState(false);
  const id = useId().replaceAll(":", "");
  const { label, unit = "", color = "#5046e5" } = options.find((o) => o.key === key) || options[0];
  const points = data.map((row) => ({ ...row, amount: Number(row[key]) }));
  const Plot = bars ? BarChart : AreaChart;
  return (
    <section className="plot-card">
      <div className="plot-head">
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="plot-tools">
          {options.length > 1 && (
            <div className="plot-switch" role="group" aria-label={title + " metric"}>
              {options.map((o) => (
                <button
                  type="button"
                  key={o.key}
                  aria-pressed={key === o.key}
                  onClick={() => setKey(o.key)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="plot-table"
            onClick={() => setTable(!table)}
            aria-label={(table ? "Show chart for " : "Show data table for ") + title}
            title={table ? "Show chart" : "Show data table"}
          >
            {table ? <ChartNoAxesCombined size={17} /> : <Table2 size={17} />}
          </button>
        </div>
      </div>
      {!points.length ? (
        <p className="plot-empty">No data for these filters.</p>
      ) : table ? (
        <div className="plot-data">
          <table>
            <thead>
              <tr>
                <th>Group</th>
                {options.map((o) => (
                  <th key={o.key}>{o.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={row.label + i}>
                  <th scope="row">{row.label}</th>
                  {options.map((o) => (
                    <td key={o.key}>{fmt(row[o.key], o.unit || "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="plot-canvas" aria-label={title + " · " + label}>
          <ResponsiveContainer width="100%" height="100%">
            <Plot data={points} margin={{ top: 12, right: 20, bottom: 2, left: 0 }}>
              <defs>
                <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={bars ? 1 : 0.29} />
                  <stop offset="100%" stopColor={color} stopOpacity={bars ? 0.62 : 0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#e1e7f0" strokeDasharray="4 5" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tickMargin={10}
                padding={bars ? undefined : { left: 18, right: 12 }}
                minTickGap={5}
                tick={{ fontSize: 11 }}
              />
              <YAxis
                width={49}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                domain={[0, unit === "%" ? 100 : "auto"]}
                allowDecimals={!!unit}
                tickFormatter={(v) => v.toLocaleString("en-IN") + (unit === "%" ? "%" : "")}
              />
              <Tooltip
                content={<Detail unit={unit} label={label} />}
                cursor={bars ? { fill: "#f1f5ff" } : { stroke: color, strokeDasharray: "4 4" }}
              />
              {bars ? (
                <Bar
                  dataKey="amount"
                  radius={[7, 7, 0, 0]}
                  fill={"url(#" + id + ")"}
                  maxBarSize={52}
                  isAnimationActive={false}
                />
              ) : (
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke={color}
                  strokeWidth={3}
                  fill={"url(#" + id + ")"}
                  dot={{ r: 4, fill: "#fff", strokeWidth: 3 }}
                  activeDot={{ r: 7 }}
                  isAnimationActive={false}
                />
              )}
            </Plot>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function PlacementTrend({ rows }) {
  const dated = rows.filter((row) => /^\d{4}$/.test(row.year));
  const missing = rows.reduce((n, row) => n + (/^\d{4}$/.test(row.year) ? 0 : row.total), 0);
  const subtitle = missing
    ? "By graduation year · Year missing for " + missing.toLocaleString("en-IN")
    : "By graduation year";
  return (
    <Trend
      title="Placement trends"
      subtitle={subtitle}
      options={[
        { key: "rate", label: "Rate", unit: "%" },
        { key: "placed", label: "Placed", color: "#00877b" },
        { key: "total", label: "Students", color: "#2875d1" },
      ]}
      data={dated.map((r) => ({
        ...r,
        label: String(r.year),
        detail:
          r.placed.toLocaleString("en-IN") + " of " + r.total.toLocaleString("en-IN") + " students placed",
      }))}
    />
  );
}

export function Rankings({ title, rows, unit = "", subtitle, limit = 5, companies = false }) {
  const [all, setAll] = useState(false);
  const [selected, setSelected] = useState("");
  const highest = unit === "%" ? 100 : Math.max(...rows.map((r) => r.value), 1);
  const visible = all ? rows : rows.slice(0, limit);
  return (
    <section className="plot-card">
      <div className="plot-head">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        {rows.length > limit && (
          <button type="button" className="plot-link" onClick={() => setAll(!all)}>
            {all ? "Top " + limit : "All " + rows.length}
          </button>
        )}
      </div>
      {!visible.length && <p className="plot-empty">No data for these filters.</p>}
      {visible.map(({ name, value, detail }) => (
        <button
          type="button"
          key={name}
          aria-expanded={selected === name}
          className="rank-row"
          onClick={() => setSelected(name === selected ? "" : name)}
        >
          <span className="rank-label">
            <span className="company-label">
              {companies && <CompanyMark name={name} size={30} />}
              {name}
            </span>
            <strong>{fmt(value, unit)}</strong>
          </span>
          <span className="rank-track">
            <span style={{ width: Math.min(100, (value * 100) / highest) + "%" }} />
          </span>
          {selected === name && (
            <span className="rank-detail">
              {detail ||
                "Rank " +
                  (rows.findIndex((row) => row.value === value) + 1) +
                  " of " +
                  rows.length +
                  " · " +
                  (rows[0].value === value
                    ? "Highest value"
                    : fmt(rows[0].value - value, unit === "%" ? " points" : unit) + " below the highest")}
            </span>
          )}
        </button>
      ))}
    </section>
  );
}

export function MatchChart({ data }) {
  return (
    <Rankings
      companies
      title="Company match scores"
      unit="%"
      subtitle="Select a company to compare its score with the strongest match."
      rows={data.map((d) => ({ name: d.name, value: d.probability }))}
    />
  );
}
